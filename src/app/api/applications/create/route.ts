import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import { syncApplicationMarkdown } from "@/lib/sync";
import type { CreateApplicationInput } from "@/lib/types";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: CreateApplicationInput;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.application_name?.trim()) {
    return NextResponse.json(
      { error: "Application name is required" },
      { status: 400 }
    );
  }

  if (!body.root_directory_path?.trim()) {
    return NextResponse.json(
      { error: "Root directory path is required" },
      { status: 400 }
    );
  }

  const { data: application, error: insertError } = await supabase
    .from(TABLES.applications)
    .insert({
      application_name: body.application_name.trim(),
      description: body.description?.trim() || null,
      root_directory_path: body.root_directory_path.trim(),
      local_base_url: body.local_base_url?.trim() || null,
      technology_stack: body.technology_stack?.trim() || null,
      status: body.status?.trim() || "active",
      notes: body.notes?.trim() || null,
    })
    .select()
    .single();

  if (insertError || !application) {
    return NextResponse.json(
      { error: insertError?.message ?? "Failed to create application" },
      { status: 500 }
    );
  }

  const syncResult = await syncApplicationMarkdown(
    supabase,
    application,
    "initial"
  );

  return NextResponse.json(
    {
      application,
      sync: syncResult,
    },
    { status: 201 }
  );
}
