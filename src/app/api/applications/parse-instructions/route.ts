import { NextResponse } from "next/server";
import { readCentralApiLibraryMd } from "@/lib/filesystem";
import { discoverApplicationsWithFallback } from "@/lib/discover";
import { mergeParsedFields, parseMarkdownWithAi } from "@/lib/parse-markdown";
import {
  getExtendedSearchRoots,
  getSearchRootsForUser,
} from "@/lib/search-roots";
import { createClient } from "@/lib/supabase/server";
import type { CreateApplicationInput } from "@/lib/types";

interface ParseRequestBody {
  application_name: string;
  root_directory_path?: string;
  selected_match_path?: string;
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: ParseRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (!body.application_name?.trim()) {
    return NextResponse.json(
      { error: "Application name is required" },
      { status: 400 }
    );
  }

  let resolvedPath =
    body.selected_match_path?.trim() || body.root_directory_path?.trim() || "";
  let searchPhase: string | undefined;

  if (!resolvedPath) {
    const searchRoots = await getSearchRootsForUser(supabase, user.id);

    if (searchRoots.length === 0) {
      return NextResponse.json(
        {
          error:
            "No search folders are available on this machine. Add search folders in Settings.",
        },
        { status: 400 }
      );
    }

    const discovery = await discoverApplicationsWithFallback(
      body.application_name,
      searchRoots,
      getExtendedSearchRoots
    );

    searchPhase = discovery.search_phase;

    if (discovery.matches.length === 0) {
      return NextResponse.json(
        {
          error: `No application matching "${body.application_name}" was found in your search folders or nested subfolders.`,
          search_roots: discovery.search_roots,
          search_phase: discovery.search_phase,
          hint: "Add more search folders in Settings or check the application name.",
        },
        { status: 404 }
      );
    }

    if (discovery.matches.length > 1) {
      return NextResponse.json(
        {
          error: "Multiple matches found. Please choose the correct application.",
          matches: discovery.matches.map(
            ({ markdown_content: _content, ...match }) => match
          ),
          search_roots: discovery.search_roots,
          search_phase: discovery.search_phase,
        },
        { status: 409 }
      );
    }

    resolvedPath = discovery.matches[0].root_directory_path;
  }

  const readResult = await readCentralApiLibraryMd(resolvedPath);

  if (readResult.error) {
    return NextResponse.json({ error: readResult.error }, { status: 400 });
  }

  if (!readResult.found || !readResult.content) {
    return NextResponse.json(
      {
        error: `centralapilibrary.md not found in ${resolvedPath}`,
        file_path: readResult.filePath,
      },
      { status: 404 }
    );
  }

  try {
    const parsed = await parseMarkdownWithAi(readResult.content);
    const current: CreateApplicationInput = {
      application_name: body.application_name.trim(),
      description: "",
      root_directory_path: resolvedPath,
      local_base_url: "",
      technology_stack: "",
      status: "active",
      notes: "",
    };

    const fields = mergeParsedFields(current, parsed);
    const usedAi = Boolean(process.env.OPENAI_API_KEY);

    return NextResponse.json({
      fields,
      file_path: readResult.filePath,
      discovered_path: resolvedPath,
      parsed_with: usedAi ? "ai" : "heuristics",
      search_phase: searchPhase,
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to parse markdown";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
