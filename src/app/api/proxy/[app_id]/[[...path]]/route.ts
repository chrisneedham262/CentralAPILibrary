import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { normalizeLocalBaseUrl } from "@/lib/parse-markdown";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ app_id: string; path?: string[] }>;
}

async function handleProxy(request: Request, { params }: RouteParams) {
  const { app_id, path = [] } = await params;
  const routeSlug = path.join("/");
  const supabase = await createClient();

  const { data: application } = await supabase
    .from(TABLES.applications)
    .select("*")
    .eq("id", app_id)
    .single();

  if (!application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const baseUrl = application.local_base_url
    ? normalizeLocalBaseUrl(application.local_base_url)
    : null;

  if (!baseUrl) {
    return NextResponse.json(
      {
        error:
          "Application local base URL is missing or invalid. Sync centralapilibrary.md or set it on the application.",
      },
      { status: 400 }
    );
  }

  const method = request.method;

  const { data: route } = await supabase
    .from(TABLES.routes)
    .select("*")
    .eq("application_id", app_id)
    .eq("route_slug", routeSlug)
    .eq("status", "active")
    .maybeSingle();

  let targetUrl: string;
  let allowedMethod: string;

  if (route) {
    const sourcePath = route.source_route.startsWith("/")
      ? route.source_route
      : `/${route.source_route}`;
    targetUrl = `${baseUrl}${sourcePath}`;
    allowedMethod = route.source_method;
  } else if (routeSlug) {
    targetUrl = `${baseUrl}/api/${routeSlug}/`;
    allowedMethod = method;
  } else {
    targetUrl = `${baseUrl}/api/`;
    allowedMethod = "GET";
  }

  if (method !== allowedMethod && route) {
    return NextResponse.json(
      {
        error: `This route expects ${allowedMethod}, received ${method}.`,
        proxy_path: `/api/proxy/${app_id}/${routeSlug}`,
        source_route: route.source_route,
      },
      { status: 405 }
    );
  }

  const headers: HeadersInit = { Accept: "application/json" };
  const contentType = request.headers.get("content-type");
  if (contentType) {
    headers["Content-Type"] = contentType;
  }

  let body: string | undefined;
  if (method !== "GET" && method !== "DELETE") {
    body = await request.text();
  }

  try {
    const upstream = await fetch(targetUrl, {
      method,
      headers,
      body: body || undefined,
      cache: "no-store",
    });

    const responseText = await upstream.text();
    const responseContentType =
      upstream.headers.get("content-type") ?? "application/json";

    return new NextResponse(responseText, {
      status: upstream.status,
      headers: {
        "Content-Type": responseContentType,
        "X-Proxy-Target": targetUrl,
        "X-Proxy-Application": application.application_name,
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: `Could not reach the application at ${targetUrl}.`,
        hint: "The local application must be running for proxy routes to work. Use Sync to Live Site to save data to Supabase for 24/7 access.",
        proxy_path: `/api/proxy/${app_id}/${routeSlug}`,
        local_target: targetUrl,
      },
      { status: 502 }
    );
  }
}

export async function GET(request: Request, context: RouteParams) {
  return handleProxy(request, context);
}

export async function POST(request: Request, context: RouteParams) {
  return handleProxy(request, context);
}

export async function PUT(request: Request, context: RouteParams) {
  return handleProxy(request, context);
}

export async function PATCH(request: Request, context: RouteParams) {
  return handleProxy(request, context);
}

export async function DELETE(request: Request, context: RouteParams) {
  return handleProxy(request, context);
}
