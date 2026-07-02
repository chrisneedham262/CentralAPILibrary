import Link from "next/link";
import type { ApplicationMarkdownFile, ApplicationWithMarkdown } from "@/lib/types";

function SyncStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    success: "bg-green-100 text-green-800",
    missing_file: "bg-amber-100 text-amber-800",
    error: "bg-red-100 text-red-800",
    pending: "bg-zinc-100 text-zinc-700",
  };

  const label = status.replace(/_/g, " ");

  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[status] ?? styles.pending}`}
    >
      {label}
    </span>
  );
}

interface ApplicationCardProps {
  application: ApplicationWithMarkdown;
}

export function ApplicationCard({ application }: ApplicationCardProps) {
  const markdown: ApplicationMarkdownFile | null = application.markdown_file;

  return (
    <Link
      href={`/applications/${application.id}`}
      className="block rounded-lg border border-zinc-200 bg-white p-5 shadow-sm transition hover:border-zinc-300 hover:shadow"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg font-semibold text-zinc-900">
            {application.application_name}
          </h3>
          {application.description && (
            <p className="mt-1 text-sm text-zinc-600">{application.description}</p>
          )}
        </div>
        <SyncStatusBadge status={markdown?.sync_status ?? "pending"} />
      </div>

      <dl className="mt-4 grid gap-2 text-sm text-zinc-600">
        <div>
          <dt className="inline font-medium text-zinc-700">Path: </dt>
          <dd className="inline break-all font-mono text-xs">
            {application.root_directory_path}
          </dd>
        </div>
        {application.local_base_url && (
          <div>
            <dt className="inline font-medium text-zinc-700">URL: </dt>
            <dd className="inline font-mono text-xs">{application.local_base_url}</dd>
          </div>
        )}
        {markdown?.last_synced_at && (
          <div>
            <dt className="inline font-medium text-zinc-700">Last synced: </dt>
            <dd className="inline">
              {new Date(markdown.last_synced_at).toLocaleString()}
            </dd>
          </div>
        )}
      </dl>
    </Link>
  );
}

export { SyncStatusBadge };
