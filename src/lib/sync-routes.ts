import { TABLES } from "./constants";
import {
  buildProxyPath,
  parseApiRoutes,
  type ParsedApiRoute,
} from "./parse-routes";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SyncRoutesResult {
  routes_synced: number;
  routes: Array<ParsedApiRoute & { proxy_path: string }>;
  message: string;
}

export async function syncApplicationRoutes(
  supabase: SupabaseClient,
  applicationId: string,
  markdownContent: string
): Promise<SyncRoutesResult> {
  const parsed = parseApiRoutes(markdownContent);
  const activeRoutes = parsed.filter((r) => r.central_library_role !== "ignore");

  if (parsed.length === 0) {
    return {
      routes_synced: 0,
      routes: [],
      message:
        "No API routes found in centralapilibrary.md. Add routes under ## API Routes (or ## Available API Routes) using ### blocks or a Method | Endpoint | Description table.",
    };
  }

  const now = new Date().toISOString();
  const upserted: Array<ParsedApiRoute & { proxy_path: string }> = [];

  for (const route of parsed) {
    const proxy_path = buildProxyPath(applicationId, route.route_slug);
    const status = route.central_library_role === "ignore" ? "inactive" : "active";

    await supabase.from(TABLES.routes).upsert(
      {
        application_id: applicationId,
        route_name: route.route_name,
        route_slug: route.route_slug,
        source_route: route.source_route,
        source_method: route.source_method,
        required_inputs: route.required_inputs || null,
        expected_output: route.expected_output || null,
        central_library_role: route.central_library_role,
        proxy_path,
        status,
        synced_at: now,
      },
      { onConflict: "application_id,route_slug" }
    );

    if (status === "active") {
      upserted.push({ ...route, proxy_path });
    }
  }

  await supabase.from(TABLES.syncLogs).insert({
    application_id: applicationId,
    sync_type: "routes",
    sync_status: "success",
    message: `Synced ${activeRoutes.length} active API routes`,
  });

  return {
    routes_synced: activeRoutes.length,
    routes: upserted,
    message: `Synced ${activeRoutes.length} active API routes (${parsed.length} total in markdown).`,
  };
}
