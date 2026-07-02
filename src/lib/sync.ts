import { TABLES, SYNC_STATUS } from "./constants";
import { readCentralApiLibraryMd } from "./filesystem";
import { parseMarkdownHeuristically } from "./parse-markdown";
import type { Application } from "./types";
import type { SupabaseClient } from "@supabase/supabase-js";

export interface SyncResult {
  sync_status: string;
  message: string;
  markdown_file_path: string | null;
  last_synced_at: string | null;
}

async function logSync(
  supabase: SupabaseClient,
  applicationId: string,
  syncType: string,
  syncStatus: string,
  message: string
) {
  await supabase.from(TABLES.syncLogs).insert({
    application_id: applicationId,
    sync_type: syncType,
    sync_status: syncStatus,
    message,
  });
}

export async function syncApplicationMarkdown(
  supabase: SupabaseClient,
  application: Application,
  syncType: "initial" | "manual" = "manual"
): Promise<SyncResult> {
  const readResult = await readCentralApiLibraryMd(
    application.root_directory_path
  );

  if (readResult.error) {
    const now = new Date().toISOString();
    const payload = {
      application_id: application.id,
      application_name: application.application_name,
      markdown_file_name: "centralapilibrary.md",
      markdown_file_path: null,
      markdown_content: null,
      last_synced_at: now,
      sync_status: SYNC_STATUS.error,
      error_message: readResult.error,
    };

    await supabase
      .from(TABLES.markdownFiles)
      .upsert(payload, { onConflict: "application_id" });

    await logSync(
      supabase,
      application.id,
      syncType,
      SYNC_STATUS.error,
      readResult.error
    );

    return {
      sync_status: SYNC_STATUS.error,
      message: readResult.error,
      markdown_file_path: null,
      last_synced_at: now,
    };
  }

  if (!readResult.found) {
    const now = new Date().toISOString();
    const message = `File not found: ${readResult.filePath ?? "centralapilibrary.md"}`;
    const payload = {
      application_id: application.id,
      application_name: application.application_name,
      markdown_file_name: "centralapilibrary.md",
      markdown_file_path: readResult.filePath ?? null,
      markdown_content: null,
      last_synced_at: now,
      sync_status: SYNC_STATUS.missingFile,
      error_message: message,
    };

    await supabase
      .from(TABLES.markdownFiles)
      .upsert(payload, { onConflict: "application_id" });

    await logSync(
      supabase,
      application.id,
      syncType,
      SYNC_STATUS.missingFile,
      message
    );

    return {
      sync_status: SYNC_STATUS.missingFile,
      message,
      markdown_file_path: readResult.filePath ?? null,
      last_synced_at: now,
    };
  }

  const now = new Date().toISOString();
  const payload = {
    application_id: application.id,
    application_name: application.application_name,
    markdown_file_name: "centralapilibrary.md",
    markdown_file_path: readResult.filePath!,
    markdown_content: readResult.content!,
    last_synced_at: now,
    sync_status: SYNC_STATUS.success,
    error_message: null,
  };

  await supabase
    .from(TABLES.markdownFiles)
    .upsert(payload, { onConflict: "application_id" });

  const parsed = parseMarkdownHeuristically(readResult.content!);
  const applicationUpdates: Record<string, string> = {};

  if (parsed.local_base_url) {
    applicationUpdates.local_base_url = parsed.local_base_url;
  }

  if (parsed.technology_stack) {
    applicationUpdates.technology_stack = parsed.technology_stack;
  }

  if (Object.keys(applicationUpdates).length > 0) {
    await supabase
      .from(TABLES.applications)
      .update(applicationUpdates)
      .eq("id", application.id);
  }

  await logSync(
    supabase,
    application.id,
    syncType,
    SYNC_STATUS.success,
    parsed.local_base_url
      ? `Successfully synced centralapilibrary.md (local base URL: ${parsed.local_base_url})`
      : "Successfully synced centralapilibrary.md"
  );

  return {
    sync_status: SYNC_STATUS.success,
    message: parsed.local_base_url
      ? `Successfully synced centralapilibrary.md. Local base URL set to ${parsed.local_base_url}.`
      : "Successfully synced centralapilibrary.md",
    markdown_file_path: readResult.filePath!,
    last_synced_at: now,
  };
}
