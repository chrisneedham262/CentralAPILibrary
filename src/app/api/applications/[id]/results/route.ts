import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";
import type { ResultsResponse } from "@/lib/types";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "50");
  const routeSlug = url.searchParams.get("route_slug");

  const { data: application, error: appError } = await supabase
    .from(TABLES.applications)
    .select("*")
    .eq("id", id)
    .single();

  if (appError || !application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  let query = supabase
    .from(TABLES.results)
    .select("*")
    .eq("application_id", id)
    .order("collected_at", { ascending: false })
    .limit(Math.min(limit, 200));

  if (routeSlug) {
    query = query.eq("route_slug", routeSlug);
  }

  const { data: items, error } = await query;

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const response: ResultsResponse = {
    application_name: application.application_name,
    application_id: application.id,
    items: items ?? [],
    count: items?.length ?? 0,
    last_updated_at: items?.[0]?.collected_at ?? null,
  };

  return NextResponse.json(response);
}
