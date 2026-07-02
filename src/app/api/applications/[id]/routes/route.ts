import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { resolveApplicationLocalBaseUrl } from "@/lib/parse-markdown";
import { getPublicSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: routes } = await supabase
    .from(TABLES.routes)
    .select("*")
    .eq("application_id", id)
    .eq("status", "active")
    .order("route_name", { ascending: true });

  const baseUrl = getPublicSiteUrl(request);

  const { data: application } = await supabase
    .from(TABLES.applications)
    .select("local_base_url")
    .eq("id", id)
    .single();

  const { data: markdown_file } = await supabase
    .from(TABLES.markdownFiles)
    .select("markdown_content")
    .eq("application_id", id)
    .maybeSingle();

  const localBaseUrl = resolveApplicationLocalBaseUrl(
    application?.local_base_url,
    markdown_file?.markdown_content
  );

  const routesWithUrls = (routes ?? []).map((route) => {
    const localUrl = localBaseUrl
      ? `${localBaseUrl.replace(/\/$/, "")}${route.source_route}`
      : null;

    return {
      ...route,
      live_url: `${baseUrl}${route.proxy_path}`,
      local_url: localUrl,
      results_url: `/api/applications/${id}/results?route_slug=${route.route_slug}`,
    };
  });

  return NextResponse.json({
    routes: routesWithUrls,
    count: routesWithUrls.length,
  });
}
