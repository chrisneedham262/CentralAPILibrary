import fs from "fs/promises";
import path from "path";
import { MARKDOWN_FILE_NAME } from "./constants";

export interface MarkdownReadResult {
  found: boolean;
  filePath?: string;
  content?: string;
  error?: string;
}

async function resolveMarkdownFilePath(
  normalizedRoot: string
): Promise<string | null> {
  const exactPath = path.join(normalizedRoot, MARKDOWN_FILE_NAME);
  try {
    const stat = await fs.stat(exactPath);
    if (stat.isFile()) {
      return exactPath;
    }
  } catch {
    // Fall through to case-insensitive search.
  }

  try {
    const entries = await fs.readdir(normalizedRoot);
    const match = entries.find(
      (entry) => entry.toLowerCase() === MARKDOWN_FILE_NAME.toLowerCase()
    );
    return match ? path.join(normalizedRoot, match) : null;
  } catch {
    return null;
  }
}

export async function readCentralApiLibraryMd(
  rootDirectoryPath: string
): Promise<MarkdownReadResult> {
  const normalizedRoot = path.resolve(rootDirectoryPath.trim());

  try {
    const stat = await fs.stat(normalizedRoot);
    if (!stat.isDirectory()) {
      return {
        found: false,
        error: "Root directory path is not a valid directory",
      };
    }
  } catch {
    return {
      found: false,
      error: "Root directory path does not exist or is not accessible",
    };
  }

  const filePath = await resolveMarkdownFilePath(normalizedRoot);
  if (!filePath) {
    return {
      found: false,
      filePath: path.join(normalizedRoot, MARKDOWN_FILE_NAME),
    };
  }

  try {
    const content = await fs.readFile(filePath, "utf-8");
    return { found: true, filePath, content };
  } catch {
    return { found: false, filePath };
  }
}
