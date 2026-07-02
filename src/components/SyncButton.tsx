"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SyncButtonProps {
  applicationId: string;
}

export function SyncButton({ applicationId }: SyncButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  async function handleSync() {
    setLoading(true);
    setMessage(null);
    setStatus(null);

    try {
      const response = await fetch(`/api/applications/${applicationId}/sync`, {
        method: "POST",
      });
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error ?? "Sync failed");
        setStatus("error");
        return;
      }

      setMessage(data.message);
      setStatus(data.sync_status);
      router.refresh();
    } catch {
      setMessage("Sync failed. Please try again.");
      setStatus("error");
    } finally {
      setLoading(false);
    }
  }

  const messageStyles =
    status === "success"
      ? "bg-green-50 text-green-800"
      : status === "missing_file"
        ? "bg-amber-50 text-amber-800"
        : "bg-red-50 text-red-700";

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleSync}
        disabled={loading}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
      >
        {loading ? "Syncing..." : "Sync centralapilibrary.md"}
      </button>
      {message && (
        <p className={`rounded-md px-3 py-2 text-sm ${messageStyles}`}>{message}</p>
      )}
    </div>
  );
}
