import { NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";
import { TABLES } from "@/lib/constants";
import {
  getExistingDefaultSearchRoots,
  listUserSearchRoots,
} from "@/lib/search-roots";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [userRoots, defaultRoots] = await Promise.all([
    listUserSearchRoots(supabase, user.id),
    getExistingDefaultSearchRoots(),
  ]);

  return NextResponse.json({
    user_roots: userRoots,
    default_roots: defaultRoots,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { root_path?: string; label?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.root_path?.trim()) {
    return NextResponse.json({ error: "Root path is required" }, { status: 400 });
  }

  const resolvedPath = path.resolve(body.root_path.trim());

  try {
    const stat = await fs.stat(resolvedPath);
    if (!stat.isDirectory()) {
      return NextResponse.json(
        { error: "Path must be an existing directory" },
        { status: 400 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Path does not exist or is not accessible" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from(TABLES.searchRoots)
    .insert({
      user_id: user.id,
      root_path: resolvedPath,
      label: body.label?.trim() || path.basename(resolvedPath),
    })
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(data, { status: 201 });
}
