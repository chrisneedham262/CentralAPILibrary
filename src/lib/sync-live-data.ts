import { TABLES } from "./constants";
import { getSyncAuthorizationHeader } from "./sync-auth";
import { resolveApplicationLocalBaseUrl } from "./parse-markdown";
import type { Application, ApplicationRoute } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";

function resolveLocalBaseUrl(
  application: Application,
  markdownContent?: string | null
): string {
  const resolved = resolveApplicationLocalBaseUrl(
    application.local_base_url,
    markdownContent
  );

  if (!resolved) {
    throw new Error(
      `Local base URL is invalid${application.local_base_url ? `: "${application.local_base_url.slice(0, 80)}"` : ""}. Click Sync centralapilibrary.md to refresh it from your ## Local Base URL section, or edit the application and set it to something like http://localhost:48291.`
    );
  }

  return resolved;
}

interface ResultItem {
  external_id?: string;
  title?: string;
  url?: string;
  source?: string;
  summary?: string;
  payload?: Record<string, unknown>;
  collected_at?: string;
}

function normalizeItems(data: unknown): ResultItem[] {
  if (!data) return [];

  if (Array.isArray(data)) {
    return data.map((item, index) => normalizeItem(item, index));
  }

  if (typeof data === "object" && data !== null) {
    const obj = data as Record<string, unknown>;
    const list =
      obj.results ?? obj.items ?? obj.data ?? obj.articles ?? obj.previews;

    if (Array.isArray(list)) {
      return list.map((item, index) => normalizeItem(item, index));
    }
  }

  return [];
}

function normalizeItem(item: unknown, index: number): ResultItem {
  if (typeof item !== "object" || item === null) {
    return {
      external_id: String(index),
      title: String(item),
      payload: { value: item },
    };
  }

  const record = item as Record<string, unknown>;
  const id = record.id ?? record.pk ?? record.uuid ?? index;

  return {
    external_id: String(id),
    title: String(record.title ?? record.name ?? record.headline ?? "Untitled"),
    url: record.url ? String(record.url) : record.link ? String(record.link) : undefined,
    source: record.source
      ? String(record.source)
      : record.source_name
        ? String(record.source_name)
        : undefined,
    summary: record.summary
      ? String(record.summary)
      : record.excerpt
        ? String(record.excerpt)
        : record.description
          ? String(record.description)
          : undefined,
    payload: record as Record<string, unknown>,
    collected_at: record.collected_at
      ? String(record.collected_at)
      : record.published_at
        ? String(record.published_at)
        : undefined,
  };
}

export async function syncLiveDataFromApp(
  supabase: SupabaseClient,
  application: Application,
  routeSlug?: string,
  markdownContent?: string | null
): Promise<{ stored: number; route_slug: string; message: string }> {
  const baseUrl = resolveLocalBaseUrl(application, markdownContent);

  const { data: routes } = await supabase
    .from(TABLES.routes)
    .select("*")
    .eq("application_id", application.id)
    .eq("status", "active")
    .eq("central_library_role", "sync");

  const syncRoutes = (routes ?? []) as ApplicationRoute[];
  let targetRoute: ApplicationRoute | undefined;

  if (routeSlug) {
    targetRoute = syncRoutes.find((r) => r.route_slug === routeSlug);
  } else {
    targetRoute =
      syncRoutes.find((r) => r.route_slug === "articles") ??
      syncRoutes.find((r) => r.route_slug.includes("articles")) ??
      syncRoutes[0];
  }

  if (!targetRoute) {
    throw new Error(
      "No sync routes found. Click Sync API Routes after marking routes with Central Library Role: sync."
    );
  }

  const sourcePath = targetRoute.source_route.startsWith("/")
    ? targetRoute.source_route
    : `/${targetRoute.source_route}`;
  const fetchUrl = `${baseUrl}${sourcePath}`;
  const authorization = await getSyncAuthorizationHeader(application, baseUrl);

  const headers: HeadersInit = { Accept: "application/json" };
  if (authorization) {
    headers.Authorization = authorization;
  }

  let response: Response;
  try {
    response = await fetch(fetchUrl, {
      method: targetRoute.source_method,
      headers,
      cache: "no-store",
    });
  } catch {
    throw new Error(
      `Could not reach ${fetchUrl}. Make sure the application is running locally.`
    );
  }

  if (response.status === 401) {
    throw new Error(
      `Application returned 401 from ${fetchUrl}. Add your Django login email and password under Live sync authentication, then try again.`
    );
  }

  if (!response.ok) {
    throw new Error(`Application returned ${response.status} from ${fetchUrl}`);
  }

  const data = await response.json();
  const items = normalizeItems(data);

  if (items.length === 0) {
    return {
      stored: 0,
      route_slug: targetRoute.route_slug,
      message: `No items returned from ${targetRoute.source_route}`,
    };
  }

  const rows = items.map((item) => ({
    application_id: application.id,
    route_slug: targetRoute!.route_slug,
    external_id: item.external_id ?? null,
    title: item.title ?? null,
    url: item.url ?? null,
    source: item.source ?? null,
    summary: item.summary ?? null,
    payload: item.payload ?? null,
    collected_at: item.collected_at ?? new Date().toISOString(),
  }));

  const { error } = await supabase.from(TABLES.results).insert(rows);

  if (error) {
    throw new Error(error.message);
  }

  await supabase.from(TABLES.syncLogs).insert({
    application_id: application.id,
    sync_type: "live_data",
    sync_status: "success",
    message: `Stored ${rows.length} items from ${targetRoute.source_route}`,
  });

  return {
    stored: rows.length,
    route_slug: targetRoute.route_slug,
    message: `Stored ${rows.length} items from ${targetRoute.source_route} to Supabase.`,
  };
}
