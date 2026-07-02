"use client";

import { useEffect, useState } from "react";
import type { UserSearchRoot } from "@/lib/types";

export function SearchRootsSettings() {
  const [userRoots, setUserRoots] = useState<UserSearchRoot[]>([]);
  const [defaultRoots, setDefaultRoots] = useState<string[]>([]);
  const [rootPath, setRootPath] = useState("");
  const [label, setLabel] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  async function loadRoots() {
    setLoading(true);
    try {
      const response = await fetch("/api/settings/search-roots");
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to load search folders");
        return;
      }
      setUserRoots(data.user_roots ?? []);
      setDefaultRoots(data.default_roots ?? []);
    } catch {
      setError("Failed to load search folders");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadRoots();
  }, []);

  async function handleAdd(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setMessage(null);

    try {
      const response = await fetch("/api/settings/search-roots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ root_path: rootPath, label }),
      });
      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Failed to add search folder");
        return;
      }

      setRootPath("");
      setLabel("");
      setMessage("Search folder added.");
      await loadRoots();
    } catch {
      setError("Failed to add search folder");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    setMessage(null);

    const response = await fetch(`/api/settings/search-roots/${id}`, {
      method: "DELETE",
    });

    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Failed to remove search folder");
      return;
    }

    setMessage("Search folder removed.");
    await loadRoots();
  }

  if (loading) {
    return <p className="text-sm text-zinc-600">Loading search folders...</p>;
  }

  return (
    <div className="space-y-8">
      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-zinc-900">Your Search Folders</h2>
        <p className="mt-2 text-sm text-zinc-600">
          The Data button scans these folders first, then searches nested subfolders
          and additional locations if no match is found.
        </p>

        {userRoots.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600">
            No custom folders yet. Default machine folders are used automatically.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {userRoots.map((root) => (
              <li
                key={root.id}
                className="flex items-start justify-between gap-4 rounded-md border border-zinc-200 px-4 py-3"
              >
                <div>
                  <p className="font-medium text-zinc-900">
                    {root.label || "Search folder"}
                  </p>
                  <p className="mt-1 break-all font-mono text-xs text-zinc-600">
                    {root.root_path}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(root.id)}
                  className="shrink-0 text-sm text-red-700 hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-lg border border-zinc-200 bg-white p-5">
        <h2 className="text-lg font-semibold text-zinc-900">Add Search Folder</h2>
        <form onSubmit={handleAdd} className="mt-4 space-y-4">
          <div>
            <label htmlFor="root_path" className="mb-1 block text-sm font-medium">
              Folder Path
            </label>
            <input
              id="root_path"
              required
              value={rootPath}
              onChange={(e) => setRootPath(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
              placeholder="/Users/you/Desktop"
            />
          </div>
          <div>
            <label htmlFor="label" className="mb-1 block text-sm font-medium">
              Label
            </label>
            <input
              id="label"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
              placeholder="Desktop"
            />
          </div>
          <button
            type="submit"
            disabled={saving}
            className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? "Adding..." : "Add Folder"}
          </button>
        </form>
      </section>

      <section className="rounded-lg border border-zinc-200 bg-zinc-50 p-5">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
          Automatic Defaults On This Machine
        </h2>
        {defaultRoots.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-600">No default folders found.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {defaultRoots.map((root) => (
              <li key={root} className="break-all font-mono text-xs text-zinc-700">
                {root}
              </li>
            ))}
          </ul>
        )}
      </section>

      {message && (
        <p className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
