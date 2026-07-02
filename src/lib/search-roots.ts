import fs from "fs/promises";
import os from "os";
import path from "path";
import { TABLES } from "./constants";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface UserSearchRoot {
  id: string;
  user_id: string;
  root_path: string;
  label: string | null;
  created_at: string;
}

async function directoryExists(dirPath: string): Promise<boolean> {
  try {
    const stat = await fs.stat(dirPath);
    return stat.isDirectory();
  } catch {
    return false;
  }
}

export function getDefaultSearchRootCandidates(): string[] {
  const home = os.homedir();
  const platform = process.platform;

  const candidates = [
    path.join(home, "Desktop"),
    path.join(home, "Documents"),
    path.join(home, "Projects"),
    path.join(home, "projects"),
    path.join(home, "Development"),
    path.join(home, "dev"),
  ];

  if (platform === "win32") {
    const userProfile = process.env.USERPROFILE ?? home;
    candidates.unshift(
      path.join(userProfile, "Desktop"),
      path.join(userProfile, "Documents"),
      path.join(userProfile, "OneDrive", "Desktop"),
      path.join(userProfile, "OneDrive", "Documents")
    );
  }

  return [...new Set(candidates)];
}

export async function getExistingDefaultSearchRoots(): Promise<string[]> {
  const existing: string[] = [];

  for (const candidate of getDefaultSearchRootCandidates()) {
    if (await directoryExists(candidate)) {
      existing.push(path.resolve(candidate));
    }
  }

  return existing;
}

function getEnvSearchRoots(): string[] {
  const value = process.env.APP_SEARCH_ROOTS?.trim();
  if (!value) return [];

  return value
    .split(",")
    .map((entry) => path.resolve(entry.trim()))
    .filter(Boolean);
}

export async function getSearchRootsForUser(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const { data: userRoots } = await supabase
    .from(TABLES.searchRoots)
    .select("root_path")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  const configured = (userRoots ?? [])
    .map((row) => path.resolve(row.root_path))
    .filter(Boolean);

  const envRoots = getEnvSearchRoots();
  const defaults = await getExistingDefaultSearchRoots();

  return [...new Set([...configured, ...envRoots, ...defaults])];
}

export async function listUserSearchRoots(
  supabase: SupabaseClient,
  userId: string
): Promise<UserSearchRoot[]> {
  const { data } = await supabase
    .from(TABLES.searchRoots)
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  return data ?? [];
}

export async function getExtendedSearchRoots(
  primaryRoots: string[]
): Promise<string[]> {
  const home = os.homedir();
  const platform = process.platform;

  const additionalCandidates = [
    path.join(home, "Downloads"),
    path.join(home, "Developer"),
    path.join(home, "Sites"),
    path.join(home, "workspace"),
    path.join(home, "workspaces"),
    path.join(home, "code"),
    path.join(home, "repos"),
    path.join(home, "apps"),
    path.join(home, "Applications"),
    path.join(home, "src"),
    path.join(home, "Work"),
    path.join(home, "work"),
  ];

  if (platform === "win32") {
    const userProfile = process.env.USERPROFILE ?? home;
    additionalCandidates.push(
      path.join(userProfile, "Downloads"),
      path.join(userProfile, "source"),
      path.join(userProfile, "Source"),
      path.join(userProfile, "repos")
    );
  }

  const combined = [...new Set([...primaryRoots, ...additionalCandidates])];
  const existing: string[] = [];

  for (const candidate of combined) {
    if (await directoryExists(candidate)) {
      existing.push(path.resolve(candidate));
    }
  }

  return existing;
}
