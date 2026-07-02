"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SyncAuthFormProps {
  applicationId: string;
  initialEmail?: string | null;
  hasPassword?: boolean;
  hasBearerToken?: boolean;
}

export function SyncAuthForm({
  applicationId,
  initialEmail = "",
  hasPassword = false,
  hasBearerToken = false,
}: SyncAuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState(initialEmail ?? "");
  const [password, setPassword] = useState("");
  const [bearerToken, setBearerToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/sync-auth`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sync_auth_email: email,
            ...(password ? { sync_auth_password: password } : {}),
            ...(bearerToken ? { sync_bearer_token: bearerToken } : {}),
          }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error ?? "Failed to save sync credentials");
        return;
      }

      setPassword("");
      setBearerToken("");
      setMessage("Sync credentials saved.");
      router.refresh();
    } catch {
      setMessage("Failed to save sync credentials.");
    } finally {
      setLoading(false);
    }
  }

  async function handleClear() {
    setLoading(true);
    setMessage(null);

    try {
      const response = await fetch(
        `/api/applications/${applicationId}/sync-auth`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clear_sync_auth: true }),
        }
      );
      const data = await response.json();

      if (!response.ok) {
        setMessage(data.error ?? "Failed to clear sync credentials");
        return;
      }

      setEmail("");
      setPassword("");
      setBearerToken("");
      setMessage("Sync credentials cleared.");
      router.refresh();
    } catch {
      setMessage("Failed to clear sync credentials.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-3 rounded-md border border-zinc-200 bg-zinc-50 p-4">
      <div>
        <p className="text-sm font-medium text-zinc-800">Live sync authentication</p>
        <p className="mt-1 text-xs text-zinc-600">
          Required for protected routes like <code>/api/articles/</code>. Use your
          Django login email and password, or paste a JWT access token.
        </p>
      </div>

      <div>
        <label htmlFor="sync_auth_email" className="mb-1 block text-xs font-medium text-zinc-700">
          Sync email
        </label>
        <input
          id="sync_auth_email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="sync_auth_password" className="mb-1 block text-xs font-medium text-zinc-700">
          Sync password
        </label>
        <input
          id="sync_auth_password"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm"
          placeholder={hasPassword ? "Saved — enter to replace" : "Password"}
        />
      </div>

      <div>
        <label htmlFor="sync_bearer_token" className="mb-1 block text-xs font-medium text-zinc-700">
          Or bearer token (optional)
        </label>
        <input
          id="sync_bearer_token"
          type="password"
          value={bearerToken}
          onChange={(event) => setBearerToken(event.target.value)}
          className="w-full rounded border border-zinc-300 px-3 py-2 text-sm font-mono"
          placeholder={hasBearerToken ? "Saved — enter to replace" : "access_token value"}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-md border border-zinc-300 bg-white px-3 py-1.5 text-sm font-medium text-zinc-800 hover:bg-zinc-100 disabled:opacity-50"
        >
          {loading ? "Saving..." : "Save sync credentials"}
        </button>
        {(initialEmail || hasPassword || hasBearerToken) && (
          <button
            type="button"
            onClick={handleClear}
            disabled={loading}
            className="rounded-md border border-zinc-300 px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 disabled:opacity-50"
          >
            Clear
          </button>
        )}
      </div>

      {message && (
        <p
          className={`text-sm ${
            message.includes("saved") || message.includes("cleared")
              ? "text-green-700"
              : "text-amber-700"
          }`}
        >
          {message}
        </p>
      )}
    </form>
  );
}
