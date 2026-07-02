import { NextResponse } from "next/server";
import { discoverApplicationsWithFallback } from "@/lib/discover";
import {
  getExtendedSearchRoots,
  getSearchRootsForUser,
} from "@/lib/search-roots";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { application_name?: string };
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

  const searchRoots = await getSearchRootsForUser(supabase, user.id);
  const discovery = await discoverApplicationsWithFallback(
    body.application_name,
    searchRoots,
    getExtendedSearchRoots
  );

  return NextResponse.json({
    matches: discovery.matches.map(
      ({ markdown_content: _content, ...match }) => match
    ),
    search_roots: discovery.search_roots,
    search_phase: discovery.search_phase,
  });
}
