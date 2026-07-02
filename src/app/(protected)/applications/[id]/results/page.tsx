import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { SyncLiveButton } from "@/components/SyncLiveButton";
import { TABLES } from "@/lib/constants";
import { getPublicSiteUrl } from "@/lib/site-url";
import { createClient } from "@/lib/supabase/server";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ApplicationResultsPage({ params }: PageProps) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: application } = await supabase
    .from(TABLES.applications)
    .select("*")
    .eq("id", id)
    .single();

  if (!application) {
    notFound();
  }

  const { data: items } = await supabase
    .from(TABLES.results)
    .select("*")
    .eq("application_id", id)
    .order("collected_at", { ascending: false })
    .limit(100);

  const siteBaseUrl = getPublicSiteUrl();
  const resultsApiUrl = `${siteBaseUrl}/api/applications/${id}/results`;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href={`/applications/${id}`}
          className="text-sm text-zinc-500 hover:underline"
        >
          ← Back to application
        </Link>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-900">
          Live Results — {application.application_name}
        </h1>
        <p className="mt-2 text-sm text-zinc-600">
          Data synced from the local application and stored in Supabase. Available
          24/7 at the live API endpoint below.
        </p>
      </div>

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Live API Endpoint
        </h2>
        <code className="mt-2 block break-all rounded bg-zinc-100 p-3 text-xs">
          GET {resultsApiUrl}
        </code>
        <div className="mt-4">
          <SyncLiveButton applicationId={id} />
        </div>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-zinc-900">
          Stored Results ({items?.length ?? 0})
        </h2>

        {!items || items.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600">
            No results yet. Make sure NewsGatheringAPP is running, then click Sync
            to Live Site.
          </p>
        ) : (
          <ul className="mt-4 space-y-4">
            {items.map((item) => (
              <li
                key={item.id}
                className="rounded-md border border-zinc-200 p-4 text-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <h3 className="font-medium text-zinc-900">
                    {item.title ?? "Untitled"}
                  </h3>
                  {item.source && (
                    <span className="text-xs text-zinc-500">{item.source}</span>
                  )}
                </div>
                {item.summary && (
                  <p className="mt-2 text-zinc-600">{item.summary}</p>
                )}
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 inline-block text-xs text-blue-600 underline"
                  >
                    {item.url}
                  </a>
                )}
                <p className="mt-2 text-xs text-zinc-400">
                  {item.collected_at
                    ? new Date(item.collected_at).toLocaleString()
                    : "—"}
                  {item.route_slug ? ` · ${item.route_slug}` : ""}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
