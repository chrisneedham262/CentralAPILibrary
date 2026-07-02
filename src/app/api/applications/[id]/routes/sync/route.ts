import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { resolveApplicationLocalBaseUrl } from "@/lib/parse-markdown";
import { getPublicSiteUrl } from "@/lib/site-url";
import { syncApplicationRoutes } from "@/lib/sync-routes";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { data: markdown_file } = await supabase
    .from(TABLES.markdownFiles)
    .select("markdown_content")
    .eq("application_id", id)
    .maybeSingle();

  if (!markdown_file?.markdown_content) {
    return NextResponse.json(
      {
        error:
          "No markdown content found. Sync centralapilibrary.md first, then sync API routes.",
      },
      { status: 400 }
    );
  }

  try {
    const { data: application } = await supabase
      .from(TABLES.applications)
      .select("local_base_url")
      .eq("id", id)
      .maybeSingle();

    const resolvedLocalBaseUrl = resolveApplicationLocalBaseUrl(
      application?.local_base_url,
      markdown_file.markdown_content
    );

    if (
      resolvedLocalBaseUrl &&
      resolvedLocalBaseUrl !== application?.local_base_url
    ) {
      await supabase
        .from(TABLES.applications)
        .update({ local_base_url: resolvedLocalBaseUrl })
        .eq("id", id);
    }

    const result = await syncApplicationRoutes(
      supabase,
      id,
      markdown_file.markdown_content
    );

    const baseUrl = getPublicSiteUrl(request);
    const routes = result.routes.map((route) => ({
      ...route,
      live_url: `${baseUrl}${route.proxy_path}`,
    }));

    return NextResponse.json({
      ...result,
      routes,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to sync routes";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
