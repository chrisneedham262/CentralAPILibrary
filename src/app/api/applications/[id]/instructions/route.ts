import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { InstructionsResponse } from "@/lib/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();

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
    .select("*")
    .eq("application_id", id)
    .maybeSingle();

  const response: InstructionsResponse = {
    application_name: application.application_name,
    description: application.description,
    local_base_url: application.local_base_url,
    markdown_content: markdown_file?.markdown_content ?? null,
    last_synced_at: markdown_file?.last_synced_at ?? null,
    sync_status: markdown_file?.sync_status ?? "pending",
  };

  return NextResponse.json(response);
}
