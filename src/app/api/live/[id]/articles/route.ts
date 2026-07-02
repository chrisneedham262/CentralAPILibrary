import { NextResponse } from "next/server";
import { TABLES } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

interface RouteParams {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, { params }: RouteParams) {
  const { id } = await params;
  const supabase = await createClient();
  const url = new URL(request.url);
  const limit = Number(url.searchParams.get("limit") ?? "50");

  const { data: application, error: appError } = await supabase
    .from(TABLES.applications)
    .select("application_name")
    .eq("id", id)
    .single();

  if (appError || !application) {
    return NextResponse.json({ error: "Application not found" }, { status: 404 });
  }

  const { data: items, error } = await supabase
    .from(TABLES.results)
    .select("*")
    .eq("application_id", id)
    .eq("route_slug", "articles")
    .order("collected_at", { ascending: false })
    .limit(Math.min(limit, 200));

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    application_name: application.application_name,
    application_id: id,
    route_slug: "articles",
    items: items ?? [],
    count: items?.length ?? 0,
    last_updated_at: items?.[0]?.collected_at ?? null,
  });
}
