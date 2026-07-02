import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { syncLiveDataFromApp } from "@/lib/sync-live-data";
import { createClient } from "@/lib/supabase/server";
import type { Application } from "@/lib/types";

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

  let body: { route_slug?: string } = {};
  try {
    body = await request.json();
  } catch {
    // Optional body
  }

  const { data: application, error: appError } = await supabase
    .from(TABLES.applications)
    .select("*")
    .eq("id", id)
    .single();

  if (appError || !application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const { data: markdown_file } = await supabase
    .from(TABLES.markdownFiles)
    .select("markdown_content")
    .eq("application_id", id)
    .maybeSingle();

  try {
    const result = await syncLiveDataFromApp(
      supabase,
      application as Application,
      body.route_slug,
      markdown_file?.markdown_content
    );
    return NextResponse.json(result);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to sync live data";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
