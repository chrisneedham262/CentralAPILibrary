import type { CreateApplicationInput } from "./types";

export interface ParsedApplicationFields {
  application_name: string;
  description: string;
  local_base_url: string;
  technology_stack: string;
  status: string;
  notes: string;
}

function extractSection(markdown: string, heading: string): string {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headingPattern = new RegExp(`^##\\s*${escapedHeading}\\s*:?\\s*$`, "im");
  const lines = markdown.split(/\r?\n/);

  let startIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (headingPattern.test(lines[i])) {
      startIndex = i + 1;
      break;
    }
  }

  if (startIndex === -1) return "";

  const contentLines: string[] = [];
  for (let i = startIndex; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break;
    contentLines.push(lines[i]);
  }

  return contentLines.join("\n").trim();
}

function extractDescriptionBlock(markdown: string, heading: string): string {
  const escapedHeading = heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const headingPattern = new RegExp(`^##\\s*${escapedHeading}\\s*:?\\s*$`, "im");
  const lines = markdown.split(/\r?\n/);

  let startIndex = -1;
  for (let i = 0; i < lines.length; i++) {
    if (headingPattern.test(lines[i])) {
      startIndex = i + 1;
      break;
    }
  }

  if (startIndex === -1) return "";

  while (startIndex < lines.length && lines[startIndex].trim() === "") {
    startIndex++;
  }

  const contentLines: string[] = [];
  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];
    if (/^---\s*$/.test(line)) break;
    if (/^##\s/.test(line)) break;
    contentLines.push(line);
  }

  return contentLines.join("\n").trim();
}

function extractDescription(markdown: string): string {
  const descriptionHeadings = [
    "Application Description",
    "Application Purpose",
    "Description",
  ];

  for (const heading of descriptionHeadings) {
    const value = extractDescriptionBlock(markdown, heading);
    if (value) return value;
  }

  return extractDescriptionBlock(markdown, "What This Application Does");
}

export function normalizeLocalBaseUrl(value: string): string | null {
  const trimmed = value.trim().replace(/^`+|`+$/g, "");
  const urlMatch = trimmed.match(/https?:\/\/[^\s`|)>\]]+/i);
  if (!urlMatch) return null;

  try {
    const parsed = new URL(urlMatch[0].replace(/[`.,;]+$/, ""));
    return `${parsed.protocol}//${parsed.host}`;
  } catch {
    return null;
  }
}

function extractUrlsFromText(text: string): string[] {
  const urls: string[] = [];
  const pattern = /https?:\/\/[^\s`|)>\]]+/gi;

  for (const match of text.matchAll(pattern)) {
    urls.push(match[0].replace(/[`.,;]+$/, ""));
  }

  return urls;
}

function parseServiceUrlTable(
  section: string
): Array<{ service: string; url: string }> {
  const rows: Array<{ service: string; url: string }> = [];

  for (const line of section.split(/\r?\n/)) {
    if (!line.includes("|")) continue;

    const cells = line
      .split("|")
      .map((cell) => cell.trim())
      .filter((cell, index, arr) => {
        if (index === 0 && cell === "") return false;
        if (index === arr.length - 1 && cell === "") return false;
        return true;
      });

    if (cells.length < 2) continue;
    if (cells.every((cell) => /^:?-+:?$/.test(cell.replace(/\s/g, "")))) {
      continue;
    }

    const service = cells[0].replace(/\*\*/g, "").trim();
    const urlCell = cells[1].replace(/`/g, "").trim();
    const urlMatch = urlCell.match(/https?:\/\/[^\s]+/i);

    if (!urlMatch || service.toLowerCase() === "service") continue;

    rows.push({ service, url: urlMatch[0] });
  }

  return rows;
}

export function extractLocalBaseUrl(markdown: string): string {
  const section = extractSection(markdown, "Local Base URL");
  if (!section) return "";

  const plain = section.replace(/`/g, "").trim();
  if (/^https?:\/\//i.test(plain) && !plain.includes("\n")) {
    return normalizeLocalBaseUrl(plain) ?? "";
  }

  const tableRows = parseServiceUrlTable(section);
  const backendRow = tableRows.find(
    (row) =>
      /api\s*\(backend\)/i.test(row.service) ||
      /^api$/i.test(row.service) ||
      (/backend/i.test(row.service) && !/frontend|web ui/i.test(row.service))
  );

  if (backendRow) {
    return normalizeLocalBaseUrl(backendRow.url) ?? "";
  }

  const apiBaseRow = tableRows.find((row) =>
    /api base/i.test(row.service)
  );
  if (apiBaseRow) {
    return normalizeLocalBaseUrl(apiBaseRow.url) ?? "";
  }

  const urls =
    tableRows.length > 0
      ? tableRows.map((row) => row.url)
      : extractUrlsFromText(section);

  for (const url of urls) {
    const normalized = normalizeLocalBaseUrl(url);
    if (normalized) return normalized;
  }

  return "";
}

export function resolveApplicationLocalBaseUrl(
  storedValue: string | null | undefined,
  markdownContent?: string | null
): string | null {
  if (storedValue) {
    const normalized = normalizeLocalBaseUrl(storedValue);
    if (normalized) return normalized;
  }

  if (markdownContent) {
    const fromMarkdown = extractLocalBaseUrl(markdownContent);
    if (fromMarkdown) return fromMarkdown;
  }

  return null;
}

function inferTechnologyStack(markdown: string): string {
  const lower = markdown.toLowerCase();
  const stacks: string[] = [];

  if (lower.includes("next.js") || lower.includes("nextjs")) stacks.push("Next.js");
  if (lower.includes("django")) stacks.push("Django");
  if (lower.includes("react")) stacks.push("React");
  if (lower.includes("supabase")) stacks.push("Supabase");
  if (lower.includes("postgres")) stacks.push("PostgreSQL");

  return stacks.join(" + ");
}

export function parseMarkdownHeuristically(
  markdown: string
): ParsedApplicationFields {
  const applicationName = extractSection(markdown, "Application Name");
  const description = extractDescription(markdown);
  const whatItDoesNot = extractSection(markdown, "What This Application Does Not Do");
  const localBaseUrl = extractLocalBaseUrl(markdown);
  const limitations = extractSection(markdown, "Known Limitations");
  const aiNotes = extractSection(markdown, "Notes For AI Systems");

  const noteParts = [whatItDoesNot, limitations, aiNotes].filter(Boolean);

  return {
    application_name: applicationName,
    description,
    local_base_url: localBaseUrl,
    technology_stack: inferTechnologyStack(markdown),
    status: "active",
    notes: noteParts.join("\n\n"),
  };
}

const SYSTEM_PROMPT = `You extract structured application registration fields from a centralapilibrary.md file.

Map markdown sections to form fields using these conventions:
- application_name: "## Application Name" section
- description: use the first non-empty section from "## Application Description", "## Application Purpose", "## Description", or "## What This Application Does". Include ALL lines in that section until a line containing only --- or the next ## heading. Do not summarize to one line.
- local_base_url: "## Local Base URL" section (URL only, no markdown formatting)
- technology_stack: infer from the document (frameworks, databases, languages mentioned)
- status: "active" unless the document clearly indicates inactive or development-only
- notes: combine relevant content from "## What This Application Does Not Do", "## Known Limitations", and "## Notes For AI Systems"

Return valid JSON only with these keys: application_name, description, local_base_url, technology_stack, status, notes.
Use empty strings for missing values. status must be one of: active, inactive, development.`;

export async function parseMarkdownWithAi(
  markdown: string
): Promise<ParsedApplicationFields> {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return parseMarkdownHeuristically(markdown);
  }

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      temperature: 0.1,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Extract registration fields from this centralapilibrary.md:\n\n${markdown}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`AI parsing failed: ${errorText}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content) {
    throw new Error("AI returned an empty response");
  }

  const parsed = JSON.parse(content) as Partial<ParsedApplicationFields>;
  const validStatuses = ["active", "inactive", "development"];
  const heuristic = parseMarkdownHeuristically(markdown);

  return {
    application_name: parsed.application_name?.trim() || heuristic.application_name,
    description: heuristic.description || parsed.description?.trim() || "",
    local_base_url:
      normalizeLocalBaseUrl(parsed.local_base_url?.trim() ?? "") ||
      heuristic.local_base_url,
    technology_stack:
      parsed.technology_stack?.trim() || heuristic.technology_stack,
    status: validStatuses.includes(parsed.status ?? "")
      ? (parsed.status as string)
      : heuristic.status,
    notes: parsed.notes?.trim() || heuristic.notes,
  };
}

export function mergeParsedFields(
  current: CreateApplicationInput,
  parsed: ParsedApplicationFields
): CreateApplicationInput {
  return {
    ...current,
    application_name: parsed.application_name || current.application_name,
    description: parsed.description || current.description,
    local_base_url: parsed.local_base_url || current.local_base_url,
    technology_stack: parsed.technology_stack || current.technology_stack,
    status: parsed.status || current.status,
    notes: parsed.notes || current.notes,
  };
}
