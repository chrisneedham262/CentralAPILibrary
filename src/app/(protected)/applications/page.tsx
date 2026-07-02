import Link from "next/link";
import { redirect } from "next/navigation";
import { ApplicationCard } from "@/components/ApplicationCard";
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

export default async function ApplicationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const applications = await getApplications();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-zinc-900">Applications</h1>
          <p className="mt-2 text-zinc-600">
            All registered local AI Employee applications.
          </p>
        </div>
        <Link
          href="/applications/new"
          className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800"
        >
          Add Application
        </Link>
      </div>

      {applications.length === 0 ? (
        <p className="mt-8 text-sm text-zinc-600">
          No applications yet. Register one to get started.
        </p>
      ) : (
        <div className="mt-8 grid gap-4">
          {applications.map((application) => (
            <ApplicationCard key={application.id} application={application} />
          ))}
        </div>
      )}
    </div>
  );
}
