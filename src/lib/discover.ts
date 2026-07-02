import fs from "fs/promises";
import path from "path";
import { MARKDOWN_FILE_NAME } from "./constants";
import { parseMarkdownHeuristically } from "./parse-markdown";

export type MatchConfidence = "exact" | "folder" | "partial";
export type SearchPhase = "shallow" | "deep" | "none";

export interface DiscoveredApplication {
  application_name: string;
  root_directory_path: string;
  markdown_file_path: string;
  folder_name: string;
  confidence: MatchConfidence;
  markdown_content: string;
}

export interface DiscoverResult {
  matches: DiscoveredApplication[];
  search_phase: SearchPhase;
  search_roots: string[];
}

export interface DiscoverOptions {
  maxDepth?: number;
  maxDirectories?: number;
}

const SKIP_DIR_NAMES = new Set([
  "node_modules",
  "venv",
  ".git",
  "dist",
  "build",
  "Library",
  "Application Support",
  ".Trash",
  "Caches",
  "Cache",
  "tmp",
  "temp",
  ".next",
  ".turbo",
  "coverage",
  "__pycache__",
]);

const SHALLOW_DEPTH = 1;
const DEEP_DEPTH = 5;
const SHALLOW_DIRECTORY_LIMIT = 250;
const DEEP_DIRECTORY_LIMIT = 2000;

export function normalizeName(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

async function findMarkdownInDirectory(
  directoryPath: string
): Promise<{ filePath: string; content: string } | null> {
  const exactPath = path.join(directoryPath, MARKDOWN_FILE_NAME);

  try {
    const stat = await fs.stat(exactPath);
    if (stat.isFile()) {
      const content = await fs.readFile(exactPath, "utf-8");
      return { filePath: exactPath, content };
    }
  } catch {
    // Continue to case-insensitive lookup.
  }

  try {
    const entries = await fs.readdir(directoryPath);
    const match = entries.find(
      (entry) => entry.toLowerCase() === MARKDOWN_FILE_NAME.toLowerCase()
    );

    if (!match) return null;

    const filePath = path.join(directoryPath, match);
    const content = await fs.readFile(filePath, "utf-8");
    return { filePath, content };
  } catch {
    return null;
  }
}

function scoreMatch(
  query: string,
  folderName: string,
  markdownContent: string
): MatchConfidence | null {
  const normalizedQuery = normalizeName(query);
  if (!normalizedQuery) return null;

  const parsedName = parseMarkdownHeuristically(markdownContent).application_name;
  const normalizedMarkdownName = normalizeName(parsedName);
  const normalizedFolderName = normalizeName(folderName);

  if (normalizedMarkdownName && normalizedMarkdownName === normalizedQuery) {
    return "exact";
  }

  if (normalizedFolderName === normalizedQuery) {
    return "folder";
  }

  if (
    normalizedMarkdownName &&
    (normalizedMarkdownName.includes(normalizedQuery) ||
      normalizedQuery.includes(normalizedMarkdownName))
  ) {
    return "partial";
  }

  if (
    normalizedFolderName.includes(normalizedQuery) ||
    normalizedQuery.includes(normalizedFolderName)
  ) {
    return "partial";
  }

  return null;
}

function sortMatches(matches: DiscoveredApplication[]): DiscoveredApplication[] {
  const confidenceRank: Record<MatchConfidence, number> = {
    exact: 0,
    folder: 1,
    partial: 2,
  };

  return matches.sort((a, b) => {
    const confidenceDiff =
      confidenceRank[a.confidence] - confidenceRank[b.confidence];
    if (confidenceDiff !== 0) return confidenceDiff;
    return a.folder_name.localeCompare(b.folder_name);
  });
}

async function collectCandidateDirectories(
  searchRoots: string[],
  maxDepth: number,
  maxDirectories: number
): Promise<string[]> {
  const directories: string[] = [];
  const seen = new Set<string>();

  async function walk(currentPath: string, depth: number) {
    if (directories.length >= maxDirectories) return;
    if (depth > maxDepth) return;

    const resolved = path.resolve(currentPath);
    if (seen.has(resolved)) return;

    try {
      const stat = await fs.stat(resolved);
      if (!stat.isDirectory()) return;
    } catch {
      return;
    }

    seen.add(resolved);
    directories.push(resolved);

    if (depth === maxDepth) return;

    try {
      const entries = await fs.readdir(resolved, { withFileTypes: true });
      for (const entry of entries) {
        if (directories.length >= maxDirectories) return;
        if (!entry.isDirectory()) continue;
        if (entry.name.startsWith(".")) continue;
        if (SKIP_DIR_NAMES.has(entry.name)) continue;
        await walk(path.join(resolved, entry.name), depth + 1);
      }
    } catch {
      // Skip unreadable directories.
    }
  }

  for (const root of searchRoots) {
    if (directories.length >= maxDirectories) break;
    await walk(path.resolve(root), 0);
  }

  return directories;
}

export async function discoverApplications(
  applicationName: string,
  searchRoots: string[],
  options: DiscoverOptions = {}
): Promise<DiscoveredApplication[]> {
  if (!applicationName.trim()) return [];
  if (searchRoots.length === 0) return [];

  const maxDepth = options.maxDepth ?? SHALLOW_DEPTH;
  const maxDirectories = options.maxDirectories ?? SHALLOW_DIRECTORY_LIMIT;
  const directories = await collectCandidateDirectories(
    searchRoots,
    maxDepth,
    maxDirectories
  );
  const matches: DiscoveredApplication[] = [];

  for (const directoryPath of directories) {
    const markdown = await findMarkdownInDirectory(directoryPath);
    if (!markdown) continue;

    const confidence = scoreMatch(
      applicationName,
      path.basename(directoryPath),
      markdown.content
    );

    if (!confidence) continue;

    const parsedName =
      parseMarkdownHeuristically(markdown.content).application_name ||
      applicationName.trim();

    matches.push({
      application_name: parsedName,
      root_directory_path: directoryPath,
      markdown_file_path: markdown.filePath,
      folder_name: path.basename(directoryPath),
      confidence,
      markdown_content: markdown.content,
    });
  }

  return sortMatches(matches);
}

export async function discoverApplicationsWithFallback(
  applicationName: string,
  primaryRoots: string[],
  getExtendedRoots: (primary: string[]) => Promise<string[]>
): Promise<DiscoverResult> {
  const shallowMatches = await discoverApplications(applicationName, primaryRoots, {
    maxDepth: SHALLOW_DEPTH,
    maxDirectories: SHALLOW_DIRECTORY_LIMIT,
  });

  if (shallowMatches.length > 0) {
    return {
      matches: shallowMatches,
      search_phase: "shallow",
      search_roots: primaryRoots,
    };
  }

  const extendedRoots = await getExtendedRoots(primaryRoots);
  const deepMatches = await discoverApplications(applicationName, extendedRoots, {
    maxDepth: DEEP_DEPTH,
    maxDirectories: DEEP_DIRECTORY_LIMIT,
  });

  return {
    matches: deepMatches,
    search_phase: deepMatches.length > 0 ? "deep" : "none",
    search_roots: extendedRoots,
  };
}
