import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DeleteApplicationButton } from "@/components/DeleteApplicationButton";
import { MarkdownViewer } from "@/components/MarkdownViewer";
import { SyncButton } from "@/components/SyncButton";
import { SyncStatusBadge } from "@/components/ApplicationCard";
import { createClient } from "@/lib/supabase/server";
import { TABLES } from "@/lib/constants";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ApplicationDetailPage({ params }: PageProps) {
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

  const { data: markdown_file } = await supabase
    .from(TABLES.markdownFiles)
    .select("*")
    .eq("application_id", id)
    .maybeSingle();

  const { data: sync_logs } = await supabase
    .from(TABLES.syncLogs)
    .select("*")
    .eq("application_id", id)
    .order("created_at", { ascending: false })
    .limit(5);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link href="/applications" className="text-sm text-zinc-500 hover:underline">
            ← Back to applications
          </Link>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-900">
            {application.application_name}
          </h1>
          {application.description && (
            <p className="mt-2 text-zinc-600">{application.description}</p>
          )}
        </div>
        <SyncStatusBadge status={markdown_file?.sync_status ?? "pending"} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-zinc-200 bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Application Details
          </h2>
          <dl className="mt-4 space-y-3 text-sm">
            <div>
              <dt className="font-medium text-zinc-700">Root Directory</dt>
              <dd className="mt-1 break-all font-mono text-xs text-zinc-600">
                {application.root_directory_path}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-700">Local Base URL</dt>
              <dd className="mt-1 font-mono text-xs text-zinc-600">
                {application.local_base_url ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-700">Technology Stack</dt>
              <dd className="mt-1 text-zinc-600">
                {application.technology_stack ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-700">Status</dt>
              <dd className="mt-1 capitalize text-zinc-600">
                {application.status ?? "—"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-700">Last Synced</dt>
              <dd className="mt-1 text-zinc-600">
                {markdown_file?.last_synced_at
                  ? new Date(markdown_file.last_synced_at).toLocaleString()
                  : "Never"}
              </dd>
            </div>
            <div>
              <dt className="font-medium text-zinc-700">Markdown File Path</dt>
              <dd className="mt-1 break-all font-mono text-xs text-zinc-600">
                {markdown_file?.markdown_file_path ?? "Not found"}
              </dd>
            </div>
            {application.notes && (
              <div>
                <dt className="font-medium text-zinc-700">Notes</dt>
                <dd className="mt-1 text-zinc-600">{application.notes}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="rounded-lg border border-zinc-200 bg-white p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Sync & AI Access
          </h2>
          <div className="mt-4 space-y-4">
            <SyncButton applicationId={application.id} />
            <div>
              <p className="text-sm font-medium text-zinc-700">AI Instructions Endpoint</p>
              <code className="mt-1 block break-all rounded bg-zinc-100 p-2 text-xs">
                GET /api/applications/{application.id}/instructions
              </code>
            </div>
            <DeleteApplicationButton
              applicationId={application.id}
              applicationName={application.application_name}
            />
          </div>
        </section>
      </div>

      {markdown_file?.sync_status === "missing_file" && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          <strong>Warning:</strong> centralapilibrary.md was not found in the root
          directory. The application is registered, but it cannot be fully documented
          until you add the file and sync again.
        </div>
      )}

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-zinc-900">
          centralapilibrary.md Content
        </h2>
        {markdown_file?.markdown_content ? (
          <div className="mt-4">
            <MarkdownViewer content={markdown_file.markdown_content} />
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-600">
            No markdown content available yet.
          </p>
        )}
      </section>

      {markdown_file?.markdown_content && (
        <section className="rounded-lg border border-zinc-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-zinc-900">Raw Markdown</h2>
          <pre className="mt-4 overflow-x-auto rounded-md bg-zinc-900 p-4 text-xs text-zinc-100">
            {markdown_file.markdown_content}
          </pre>
        </section>
      )}

      {sync_logs && sync_logs.length > 0 && (
        <section className="rounded-lg border border-zinc-200 bg-white p-5">
          <h2 className="text-lg font-semibold text-zinc-900">Recent Sync Logs</h2>
          <ul className="mt-4 space-y-2 text-sm">
            {sync_logs.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-100 pb-2"
              >
                <span className="capitalize">{log.sync_type}</span>
                <span className="capitalize text-zinc-600">{log.sync_status}</span>
                <span className="text-zinc-500">
                  {new Date(log.created_at).toLocaleString()}
                </span>
                {log.message && (
                  <span className="w-full text-zinc-600">{log.message}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
