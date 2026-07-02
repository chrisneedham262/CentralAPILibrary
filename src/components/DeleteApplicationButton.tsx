"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface DeleteApplicationButtonProps {
  applicationId: string;
  applicationName: string;
}

export function DeleteApplicationButton({
  applicationId,
  applicationName,
}: DeleteApplicationButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleDelete() {
    const confirmed = window.confirm(
      `Delete "${applicationName}" from the Central API Library?`
    );
    if (!confirmed) return;

    setLoading(true);
    try {
      const response = await fetch(`/api/applications/${applicationId}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const data = await response.json();
        alert(data.error ?? "Failed to delete application");
        return;
      }

      router.push("/applications");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={loading}
      className="rounded-md border border-red-300 px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
    >
      {loading ? "Deleting..." : "Delete Application"}
    </button>
  );
}
