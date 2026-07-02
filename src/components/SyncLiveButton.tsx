"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SyncLiveButtonProps {
  applicationId: string;
  routeSlug?: string;
  label?: string;
}

export function SyncLiveButton({
  applicationId,
  routeSlug,
  label = "Sync to Live Site",
}: SyncLiveButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/sync-live`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(routeSlug ? { route_slug: routeSlug } : {}),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error ?? "Failed to sync live data");
        return;
      }

      setMessage(data.message);
      router.refresh();
    } catch {
      setMessage("Failed to sync live data.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSync}
        disabled={loading}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
      >
        {loading ? "Syncing..." : label}
      </button>
      {message && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            message.includes("Stored")
              ? "bg-green-50 text-green-800"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          {message}
        </p>
      )}
    </div>
  );
}
