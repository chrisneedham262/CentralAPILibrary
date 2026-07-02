import { redirect } from "next/navigation";
import { ApplicationForm } from "@/components/ApplicationForm";
import { createClient } from "@/lib/supabase/server";

export default async function NewApplicationPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-semibold text-zinc-900">Add Application</h1>
      <p className="mt-2 text-zinc-600">
        Enter the application name and click <strong>Data</strong>. The app will
        search your folders on this machine, find{" "}
        <code className="rounded bg-zinc-100 px-1 py-0.5 text-sm">
          centralapilibrary.md
        </code>
        , and auto-fill the form. Review the fields and click Register Application.
      </p>

      <div className="mt-8 rounded-lg border border-zinc-200 bg-white p-6">
        <ApplicationForm />
      </div>
    </div>
  );
}
