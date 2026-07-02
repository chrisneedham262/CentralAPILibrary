"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export function Navbar() {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="border-b border-zinc-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/dashboard" className="text-lg font-semibold text-zinc-900">
            Central API Library
          </Link>
          <nav className="flex gap-4 text-sm">
            <Link href="/dashboard" className="text-zinc-600 hover:text-zinc-900">
              Dashboard
            </Link>
            <Link href="/applications" className="text-zinc-600 hover:text-zinc-900">
              Applications
            </Link>
            <Link
              href="/applications/new"
              className="text-zinc-600 hover:text-zinc-900"
            >
              Add Application
            </Link>
            <Link href="/settings" className="text-zinc-600 hover:text-zinc-900">
              Settings
            </Link>
          </nav>
        </div>
        <button
          type="button"
          onClick={handleSignOut}
          className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-700 hover:bg-zinc-50"
        >
          Sign Out
        </button>
      </div>
    </header>
  );
}
