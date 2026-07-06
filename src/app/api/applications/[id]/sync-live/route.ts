import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { isLocalSyncEnabled } from "@/lib/local-sync";
import { syncLiveDataFromApp } from "@/lib/sync-live-data";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Application } from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";

interface RouteParams {
  params: Promise<{ id: string }>;
}

async function getSupabaseForSyncLive(
  localSync: boolean
): Promise<SupabaseClient | null> {
  if (localSync) {
    try {
      return createAdminClient();
    } catch {
      return null;
    }
  }

  return createClient();
}

export async function POST(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const localSync = isLocalSyncEnabled();
  const supabase = await getSupabaseForSyncLive(localSync);

  if (!supabase) {
    return NextResponse.json(
      {
        error: localSync
          ? "Local sync requires SUPABASE_SERVICE_ROLE_KEY in Central API Library environment"
          : "Unauthorized",
      },
      { status: 401 }
    );
  }

  if (!localSync) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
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
