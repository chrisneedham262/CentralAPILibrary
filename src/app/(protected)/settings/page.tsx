import { SearchRootsSettings } from "@/components/SearchRootsSettings";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-semibold text-zinc-900">Settings</h1>
      <p className="mt-2 text-zinc-600">
        Configure where the app searches for local AI Employee applications on this
        machine.
      </p>

      <div className="mt-8">
        <SearchRootsSettings />
      </div>
    </div>
  );
}
