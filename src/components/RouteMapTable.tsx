"use client";

import type { ApplicationRoute } from "@/lib/types";

interface RouteWithUrls extends ApplicationRoute {
  live_url?: string;
  local_url?: string | null;
}

interface RouteMapTableProps {
  routes: RouteWithUrls[];
  applicationId: string;
  siteBaseUrl: string;
}

function CopyButton({ value }: { value: string }) {
  async function handleCopy() {
    await navigator.clipboard.writeText(value);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="shrink-0 rounded border border-zinc-300 px-2 py-0.5 text-xs text-zinc-600 hover:bg-zinc-50"
    >
      Copy
    </button>
  );
}

export function RouteMapTable({
  routes,
  applicationId,
  siteBaseUrl,
}: RouteMapTableProps) {
  if (routes.length === 0) {
    return (
      <p className="text-sm text-zinc-600">
        No API routes synced yet. Sync centralapilibrary.md first, then click{" "}
        <strong>Sync API Routes</strong>.
      </p>
    );
  }

  const syncRoutes = routes.filter((r) => r.central_library_role === "sync");
  const triggerRoutes = routes.filter((r) => r.central_library_role === "trigger");
  const otherRoutes = routes.filter(
    (r) => r.central_library_role !== "sync" && r.central_library_role !== "trigger"
  );

  function renderGroup(title: string, group: RouteWithUrls[]) {
    if (group.length === 0) return null;

    return (
      <div className="space-y-3">
        <h3 className="text-sm font-semibold text-zinc-800">{title}</h3>
        <ul className="space-y-4">
          {group.map((route) => {
            const liveUrl = route.live_url ?? `${siteBaseUrl}${route.proxy_path}`;
            const localUrl =
              route.local_url ??
              (route.source_route ? `(local)${route.source_route}` : "—");
            const resultsUrl = `${siteBaseUrl}/api/live/${applicationId}/articles`;

            return (
              <li
                key={route.id}
                className="rounded-md border border-zinc-200 bg-zinc-50 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-zinc-900">{route.route_name}</span>
                  <span className="rounded bg-zinc-200 px-2 py-0.5 font-mono text-xs">
                    {route.source_method}
                  </span>
                </div>

                <dl className="mt-3 space-y-2 text-xs">
                  <div>
                    <dt className="font-medium text-zinc-500">Local Django route</dt>
                    <dd className="mt-0.5 flex items-start gap-2 break-all font-mono text-zinc-700">
                      <span className="min-w-0 flex-1">{localUrl}</span>
                      {route.local_url && <CopyButton value={route.local_url} />}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-zinc-500">Live Vercel proxy (pull)</dt>
                    <dd className="mt-0.5 flex items-start gap-2 break-all font-mono text-zinc-700">
                      <span className="min-w-0 flex-1">{liveUrl}</span>
                      <CopyButton value={liveUrl} />
                    </dd>
                  </div>
                  {route.central_library_role === "sync" &&
                    (route.route_slug === "articles" ||
                      route.route_slug.includes("articles")) && (
                    <div>
                      <dt className="font-medium text-zinc-500">
                        Live cached results (push via Sync to Live Site)
                      </dt>
                      <dd className="mt-0.5 flex items-start gap-2 break-all font-mono text-zinc-700">
                        <span className="min-w-0 flex-1">{resultsUrl}</span>
                        <CopyButton value={resultsUrl} />
                      </dd>
                    </div>
                  )}
                </dl>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {renderGroup("Sync routes (read & save to Supabase)", syncRoutes)}
      {renderGroup("Trigger routes (run actions)", triggerRoutes)}
      {renderGroup("Other mapped routes", otherRoutes)}
    </div>
  );
}
