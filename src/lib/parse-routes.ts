export type CentralLibraryRole = "sync" | "trigger" | "ignore";

export interface ParsedApiRoute {
  route_name: string;
  source_route: string;
  source_method: string;
  required_inputs: string;
  expected_output: string;
  central_library_role: CentralLibraryRole;
  route_slug: string;
}

function extractField(block: string, field: string): string {
  const pattern = new RegExp(`^${field}\\s*:\\s*(.*)$`, "im");
  const match = block.match(pattern);
  return match?.[1]?.trim() ?? "";
}

export function normalizeEndpointToPath(endpoint: string): string {
  let path = endpoint.trim().replace(/^`+|`+$/g, "");
  path = path.replace(/^https?:\/\/[^/]+/i, "");
  if (!path.startsWith("/")) {
    path = `/${path}`;
  }
  return path;
}

export function sourceRouteToSlug(sourceRoute: string, method = "GET"): string {
  let path = normalizeEndpointToPath(sourceRoute);
  path = path.replace(/^\/api\//, "");
  path = path.replace(/\/$/, "");
  const base = path || "root";
  const normalizedMethod = method.toUpperCase();

  if (normalizedMethod === "GET") {
    return base;
  }

  return `${base}-${normalizedMethod.toLowerCase()}`;
}

function parseRole(
  roleRaw: string,
  method: string
): CentralLibraryRole {
  const role = roleRaw.toLowerCase().trim();
  if (role === "sync" || role === "trigger" || role === "ignore") {
    return role;
  }

  const normalizedMethod = method.toUpperCase();
  if (normalizedMethod === "POST") return "trigger";
  if (normalizedMethod === "GET") return "sync";
  return "ignore";
}

function routeNameFromDescription(description: string, sourceRoute: string): string {
  if (description.trim()) {
    return description.trim().slice(0, 120);
  }

  const slug = sourceRouteToSlug(sourceRoute);
  return slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function parseBlockRoutes(section: string): ParsedApiRoute[] {
  const blocks = section.split(/^###\s+/m).filter(Boolean);
  const routes: ParsedApiRoute[] = [];

  for (const block of blocks) {
    const lines = block.trim().split(/\r?\n/);
    const routeName = lines[0]?.trim();
    if (!routeName) continue;

    const sourceRoute = extractField(block, "Route");
    const sourceMethod = (extractField(block, "Method") || "GET").toUpperCase();
    const roleRaw = extractField(block, "Central Library Role");

    if (!sourceRoute) continue;

    const normalizedRoute = normalizeEndpointToPath(sourceRoute);

    routes.push({
      route_name: routeName,
      source_route: normalizedRoute,
      source_method: sourceMethod,
      required_inputs: extractField(block, "Required Inputs"),
      expected_output: extractField(block, "Expected Output"),
      central_library_role: parseRole(roleRaw, sourceMethod),
      route_slug: sourceRouteToSlug(normalizedRoute, sourceMethod),
    });
  }

  return routes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim();
  if (!trimmed) return [];

  if (trimmed.includes("|")) {
    return trimmed
      .split("|")
      .map((cell) => cell.trim())
      .filter((cell, index, arr) => {
        if (index === 0 && cell === "") return false;
        if (index === arr.length - 1 && cell === "") return false;
        return true;
      });
  }

  if (trimmed.includes("\t")) {
    return trimmed.split("\t").map((cell) => cell.trim());
  }

  return [];
}

function isSeparatorRow(cells: string[]): boolean {
  return cells.every((cell) => /^:?-+:?$/.test(cell.replace(/\s/g, "")));
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map((h) => h.toLowerCase().replace(/\s+/g, " "));
  for (const candidate of candidates) {
    const index = normalized.findIndex(
      (header) => header === candidate || header.includes(candidate)
    );
    if (index !== -1) return index;
  }
  return -1;
}

function parseTableRoutes(section: string): ParsedApiRoute[] {
  const routes: ParsedApiRoute[] = [];
  const lines = section.split(/\r?\n/);

  let methodIndex = -1;
  let endpointIndex = -1;
  let descriptionIndex = -1;
  let roleIndex = -1;

  for (const line of lines) {
    const cells = splitTableRow(line);
    if (cells.length < 2) {
      continue;
    }

    if (isSeparatorRow(cells)) {
      continue;
    }

    const lowerCells = cells.map((c) => c.toLowerCase());
    const looksLikeHeader =
      lowerCells.some((c) => c.includes("method")) &&
      lowerCells.some((c) => c.includes("endpoint") || c.includes("route") || c.includes("url"));

    if (looksLikeHeader) {
      methodIndex = findColumnIndex(cells, ["method"]);
      endpointIndex = findColumnIndex(cells, ["endpoint", "route", "url", "path"]);
      descriptionIndex = findColumnIndex(cells, ["description", "name", "purpose"]);
      roleIndex = findColumnIndex(cells, [
        "central library role",
        "library role",
        "role",
      ]);
      continue;
    }

    if (methodIndex === -1 || endpointIndex === -1) {
      continue;
    }

    const method = (cells[methodIndex] ?? "GET").replace(/`/g, "").toUpperCase();
    const endpoint = (cells[endpointIndex] ?? "").replace(/`/g, "").trim();
    const description = descriptionIndex >= 0 ? cells[descriptionIndex] ?? "" : "";
    const roleRaw = roleIndex >= 0 ? cells[roleIndex] ?? "" : "";

    if (!endpoint || !/^https?:\/\//i.test(endpoint) && !endpoint.startsWith("/")) {
      continue;
    }

    if (!["GET", "POST", "PUT", "PATCH", "DELETE"].includes(method)) {
      continue;
    }

    const normalizedRoute = normalizeEndpointToPath(endpoint);

    routes.push({
      route_name: routeNameFromDescription(description, normalizedRoute),
      source_route: normalizedRoute,
      source_method: method,
      required_inputs: "",
      expected_output: description,
      central_library_role: parseRole(roleRaw, method),
      route_slug: sourceRouteToSlug(normalizedRoute, method),
    });
  }

  return routes;
}

function dedupeRoutes(routes: ParsedApiRoute[]): ParsedApiRoute[] {
  const seen = new Map<string, ParsedApiRoute>();

  for (const route of routes) {
    const key = `${route.source_method}:${route.source_route}`;
    if (!seen.has(key)) {
      seen.set(key, route);
    }
  }

  return Array.from(seen.values());
}

export function parseApiRoutes(markdown: string): ParsedApiRoute[] {
  const routesSection = extractApiRoutesSection(markdown);
  if (!routesSection) return [];

  const blockRoutes = parseBlockRoutes(routesSection);
  const tableRoutes = parseTableRoutes(routesSection);

  return dedupeRoutes([...blockRoutes, ...tableRoutes]);
}

const API_ROUTES_SECTION_HEADING =
  /^##\s*(?:Available\s+)?API Routes\b/i;

function extractApiRoutesSection(markdown: string): string | null {
  const lines = markdown.split(/\r?\n/);
  let startIndex = -1;

  for (let i = 0; i < lines.length; i++) {
    if (API_ROUTES_SECTION_HEADING.test(lines[i])) {
      startIndex = i + 1;
      break;
    }
  }

  if (startIndex === -1) return null;

  const contentLines: string[] = [];
  for (let i = startIndex; i < lines.length; i++) {
    if (/^##\s/.test(lines[i])) break;
    contentLines.push(lines[i]);
  }

  return contentLines.join("\n").trim() || null;
}

export function buildProxyPath(applicationId: string, routeSlug: string): string {
  return `/api/proxy/${applicationId}/${routeSlug}`;
}
