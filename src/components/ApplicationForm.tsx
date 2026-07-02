"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { CreateApplicationInput, DiscoveredApplicationMatch } from "@/lib/types";

const initialForm: CreateApplicationInput = {
  application_name: "",
  description: "",
  root_directory_path: "",
  local_base_url: "",
  technology_stack: "",
  status: "active",
  notes: "",
};

export function ApplicationForm() {
  const router = useRouter();
  const [form, setForm] = useState<CreateApplicationInput>(initialForm);
  const [error, setError] = useState<string | null>(null);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [parseMessage, setParseMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [matches, setMatches] = useState<DiscoveredApplicationMatch[]>([]);

  function updateField<K extends keyof CreateApplicationInput>(
    key: K,
    value: CreateApplicationInput[K]
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function fillFromPath(selectedMatchPath?: string) {
    const response = await fetch("/api/applications/parse-instructions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        application_name: form.application_name,
        root_directory_path: selectedMatchPath ? undefined : form.root_directory_path,
        selected_match_path: selectedMatchPath,
      }),
    });

    const data = await response.json();

    if (response.status === 409) {
      setMatches(data.matches ?? []);
      const depthNote =
        data.search_phase === "deep"
          ? " Deeper search was used to find these nested matches."
          : "";
      setParseMessage(
        `Multiple applications matched this name.${depthNote} Choose the correct folder below.`
      );
      return;
    }

    if (!response.ok) {
      setMatches([]);
      setParseMessage(data.error ?? "Could not find or read centralapilibrary.md");
      return;
    }

    setMatches([]);
    setForm((current) => ({
      ...current,
      ...data.fields,
      root_directory_path: data.discovered_path ?? data.fields.root_directory_path,
    }));

    const method = data.parsed_with === "ai" ? "AI" : "template rules";
    const depthNote =
      data.search_phase === "deep"
        ? " (found in a nested folder during deeper search)"
        : "";
    setParseMessage(
      `Found ${data.discovered_path} and populated fields using ${method}${depthNote}. Review and click Register Application.`
    );
  }

  async function handleFillFromData() {
    if (!form.application_name.trim()) {
      setParseMessage("Enter the application name first.");
      return;
    }

    setParsing(true);
    setParseMessage(null);
    setError(null);
    setMatches([]);

    try {
      setParseMessage("Searching configured folders...");
      await fillFromPath();
    } catch {
      setParseMessage("Failed to discover and parse centralapilibrary.md.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSelectMatch(matchPath: string) {
    setParsing(true);
    setParseMessage(null);
    setError(null);

    try {
      await fillFromPath(matchPath);
    } catch {
      setParseMessage("Failed to parse the selected application.");
    } finally {
      setParsing(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setSyncMessage(null);
    setParseMessage(null);

    try {
      const response = await fetch("/api/applications/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error ?? "Failed to create application");
        return;
      }

      if (data.sync?.sync_status === "missing_file") {
        setSyncMessage(
          "Application saved, but centralapilibrary.md was not found. Add the file and sync from the detail page."
        );
      } else if (data.sync?.sync_status === "success") {
        setSyncMessage("Application registered and centralapilibrary.md synced successfully.");
      } else if (data.sync?.message) {
        setSyncMessage(data.sync.message);
      }

      router.push(`/applications/${data.application.id}`);
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const canFillFromData = form.application_name.trim().length > 0;

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label htmlFor="application_name" className="mb-1 block text-sm font-medium">
          Application Name *
        </label>
        <div className="flex gap-2">
          <input
            id="application_name"
            required
            value={form.application_name}
            onChange={(e) => updateField("application_name", e.target.value)}
            className="min-w-0 flex-1 rounded-md border border-zinc-300 px-3 py-2 text-sm"
            placeholder="Lead Discovery Employee"
          />
          <button
            type="button"
            onClick={handleFillFromData}
            disabled={!canFillFromData || parsing}
            title="Find centralapilibrary.md and auto-fill fields"
            className="shrink-0 rounded-md border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {parsing ? "Finding..." : "Data"}
          </button>
        </div>
        <p className="mt-1 text-xs text-zinc-500">
          Enter the name and click Data. The app will search your configured folders on
          this machine.{" "}
          <Link href="/settings" className="underline">
            Manage search folders
          </Link>
          .
        </p>
      </div>

      <div>
        <label htmlFor="root_directory_path" className="mb-1 block text-sm font-medium">
          Root Directory Path *
        </label>
        <input
          id="root_directory_path"
          required
          value={form.root_directory_path}
          onChange={(e) => updateField("root_directory_path", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
          placeholder="Auto-filled when Data finds the application"
        />
        <p className="mt-1 text-xs text-zinc-500">
          Usually filled automatically. Edit only if you need to override the discovered
          path.
        </p>
      </div>

      {matches.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-900">Choose the correct match</p>
          <ul className="mt-3 space-y-2">
            {matches.map((match) => (
              <li key={match.root_directory_path}>
                <button
                  type="button"
                  onClick={() => handleSelectMatch(match.root_directory_path)}
                  disabled={parsing}
                  className="w-full rounded-md border border-amber-300 bg-white px-3 py-2 text-left text-sm hover:bg-amber-100 disabled:opacity-50"
                >
                  <span className="font-medium text-zinc-900">
                    {match.application_name}
                  </span>
                  <span className="mt-1 block font-mono text-xs text-zinc-600">
                    {match.root_directory_path}
                  </span>
                  <span className="mt-1 block text-xs capitalize text-zinc-500">
                    {match.confidence} match
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div>
        <label htmlFor="description" className="mb-1 block text-sm font-medium">
          Application Description
        </label>
        <textarea
          id="description"
          rows={3}
          value={form.description}
          onChange={(e) => updateField("description", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label htmlFor="local_base_url" className="mb-1 block text-sm font-medium">
          Local Base URL
        </label>
        <input
          id="local_base_url"
          value={form.local_base_url}
          onChange={(e) => updateField("local_base_url", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 font-mono text-sm"
          placeholder="http://localhost:8010"
        />
      </div>

      <div>
        <label htmlFor="technology_stack" className="mb-1 block text-sm font-medium">
          Main Technology Stack
        </label>
        <input
          id="technology_stack"
          value={form.technology_stack}
          onChange={(e) => updateField("technology_stack", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
          placeholder="Django + Next.js"
        />
      </div>

      <div>
        <label htmlFor="status" className="mb-1 block text-sm font-medium">
          Status
        </label>
        <select
          id="status"
          value={form.status}
          onChange={(e) => updateField("status", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        >
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="development">Development</option>
        </select>
      </div>

      <div>
        <label htmlFor="notes" className="mb-1 block text-sm font-medium">
          Notes
        </label>
        <textarea
          id="notes"
          rows={3}
          value={form.notes}
          onChange={(e) => updateField("notes", e.target.value)}
          className="w-full rounded-md border border-zinc-300 px-3 py-2 text-sm"
        />
      </div>

      {parseMessage && (
        <p
          className={`rounded-md px-3 py-2 text-sm ${
            parseMessage.includes("populated") || parseMessage.includes("Found")
              ? "bg-green-50 text-green-800"
              : "bg-amber-50 text-amber-800"
          }`}
        >
          {parseMessage}
        </p>
      )}
      {error && (
        <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}
      {syncMessage && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {syncMessage}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
      >
        {loading ? "Saving..." : "Register Application"}
      </button>
    </form>
  );
}
