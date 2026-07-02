import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { TABLES } from "@/lib/constants";
import type { ApplicationWithMarkdown } from "@/lib/types";

async function getApplications(): Promise<ApplicationWithMarkdown[]> {
  const supabase = await createClient();

  const { data: applications } = await supabase
    .from(TABLES.applications)
    .select("*")
    .order("created_at", { ascending: false });

  const { data: markdownFiles } = await supabase
    .from(TABLES.markdownFiles)
    .select("*");

  return (applications ?? []).map((app) => ({
    ...app,
    markdown_file:
      markdownFiles?.find((file) => file.application_id === app.id) ?? null,
  }));
}

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const applications = await getApplications();
  const syncedCount = applications.filter(
    (app) => app.markdown_file?.sync_status === "success"
  ).length;
  const missingCount = applications.filter(
    (app) => app.markdown_file?.sync_status === "missing_file"
  ).length;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-zinc-900">Dashboard</h1>
      <p className="mt-2 text-zinc-600">
        Central registry of local AI Employee applications and their instruction
        files.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Registered Applications</p>
          <p className="mt-1 text-3xl font-semibold">{applications.length}</p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Synced Documentation</p>
          <p className="mt-1 text-3xl font-semibold text-green-700">
            {syncedCount}
          </p>
        </div>
        <div className="rounded-lg border border-zinc-200 bg-white p-5">
          <p className="text-sm text-zinc-500">Missing centralapilibrary.md</p>
          <p className="mt-1 text-3xl font-semibold text-amber-700">
            {missingCount}
          </p>
        </div>
      </div>

      <div className="mt-10">
        <h2 className="text-lg font-medium text-zinc-900">Recent Applications</h2>
        {applications.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600">
            No applications registered yet.{" "}
            <a href="/applications/new" className="underline">
              Add your first application
            </a>
            .
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {applications.slice(0, 5).map((app) => (
              <li
                key={app.id}
                className="flex items-center justify-between rounded-md border border-zinc-200 bg-white px-4 py-3 text-sm"
              >
                <div>
                  <a
                    href={`/applications/${app.id}`}
                    className="font-medium text-zinc-900 hover:underline"
                  >
                    {app.application_name}
                  </a>
                  <p className="text-zinc-500">{app.root_directory_path}</p>
                </div>
                <span className="capitalize text-zinc-600">
                  {app.markdown_file?.sync_status?.replace(/_/g, " ") ?? "pending"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
