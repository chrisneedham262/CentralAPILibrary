export const MARKDOWN_FILE_NAME = "centralapilibrary.md";

export const TABLES = {
  applications: "central_applications",
  markdownFiles: "central_application_markdown_files",
  syncLogs: "central_application_sync_logs",
  searchRoots: "central_user_search_roots",
  routes: "central_application_routes",
  results: "central_application_results",
} as const;

export const SYNC_STATUS = {
  success: "success",
  missingFile: "missing_file",
  error: "error",
  pending: "pending",
} as const;
