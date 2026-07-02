import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    sync_auth_email?: string;
    sync_auth_password?: string;
    sync_bearer_token?: string;
    clear_sync_auth?: boolean;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updates: Record<string, string | null> = {};

  if (body.clear_sync_auth) {
    updates.sync_auth_email = null;
    updates.sync_auth_password = null;
    updates.sync_bearer_token = null;
  } else {
    if (body.sync_auth_email !== undefined) {
      updates.sync_auth_email = body.sync_auth_email.trim() || null;
    }
    if (body.sync_auth_password !== undefined) {
      updates.sync_auth_password = body.sync_auth_password || null;
    }
    if (body.sync_bearer_token !== undefined) {
      updates.sync_bearer_token = body.sync_bearer_token.trim() || null;
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No sync auth fields provided." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from(TABLES.applications)
    .update(updates)
    .eq("id", id)
    .select("id, sync_auth_email, sync_bearer_token")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "Failed to update sync credentials" },
      { status: 500 }
    );
  }

  return NextResponse.json({
    success: true,
    sync_auth_email: data.sync_auth_email,
    has_sync_password: Boolean(updates.sync_auth_password ?? body.sync_auth_password),
    has_bearer_token: Boolean(data.sync_bearer_token),
  });
}
