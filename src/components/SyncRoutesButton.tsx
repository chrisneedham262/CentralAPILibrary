"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SyncRoutesButtonProps {
  applicationId: string;
}

export function SyncRoutesButton({ applicationId }: SyncRoutesButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/routes/sync`,
        { method: "POST" }
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error ?? "Failed to sync API routes");
        return;
      }

      setMessage(data.message);
      router.refresh();
    } catch {
      setMessage("Failed to sync API routes.");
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
        className="rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-50"
      >
        {loading ? "Syncing routes..." : "Sync API Routes"}
      </button>
      {message && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            message.includes("Synced")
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
