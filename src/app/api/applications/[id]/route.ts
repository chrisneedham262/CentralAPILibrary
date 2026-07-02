import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
    .select("*")
    .eq("application_id", id)
    .maybeSingle();

  const { data: sync_logs } = await supabase
    .from(TABLES.syncLogs)
    .select("*")
    .eq("application_id", id)
    .order("created_at", { ascending: false })
    .limit(10);

  return NextResponse.json({
    ...application,
    markdown_file: markdown_file ?? null,
    sync_logs: sync_logs ?? [],
  });
}

export async function DELETE(_request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabase
    .from(TABLES.applications)
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
