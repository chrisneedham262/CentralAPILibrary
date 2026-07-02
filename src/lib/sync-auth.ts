import type { Application } from "./types";

function extractAccessToken(data: unknown): string | null {
  if (!data || typeof data !== "object") return null;

  const record = data as Record<string, unknown>;
  const token =
    record.access_token ??
    record.access ??
    record.token ??
    (record.data && typeof record.data === "object"
      ? (record.data as Record<string, unknown>).access_token
      : null);

  return typeof token === "string" && token.trim() ? token.trim() : null;
}

async function loginForAccessToken(
  baseUrl: string,
  email: string,
  password: string
): Promise<string> {
  const loginUrl = `${baseUrl.replace(/\/$/, "")}/api/auth/login/`;

  const response = await fetch(loginUrl, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(
      `Login failed (${response.status}) at ${loginUrl}. Check sync email and password.${detail ? ` ${detail.slice(0, 120)}` : ""}`
    );
  }

  const data = await response.json();
  const token = extractAccessToken(data);

  if (!token) {
    throw new Error(
      `Login succeeded but no access token was returned from ${loginUrl}.`
    );
  }

  return token;
}

export async function getSyncAuthorizationHeader(
  application: Application,
  baseUrl: string
): Promise<string | null> {
  if (application.sync_bearer_token?.trim()) {
    const token = application.sync_bearer_token.trim();
    return token.toLowerCase().startsWith("bearer ")
      ? token
      : `Bearer ${token}`;
  }

  if (application.sync_auth_email?.trim() && application.sync_auth_password) {
    const token = await loginForAccessToken(
      baseUrl,
      application.sync_auth_email.trim(),
      application.sync_auth_password
    );
    return `Bearer ${token}`;
  }

  return null;
}

export function hasSyncAuthConfigured(application: Application): boolean {
  return Boolean(
    application.sync_bearer_token?.trim() ||
      (application.sync_auth_email?.trim() && application.sync_auth_password)
  );
}
