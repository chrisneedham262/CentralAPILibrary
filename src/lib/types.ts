export interface Application {
  id: string;
  application_name: string;
  description: string | null;
  root_directory_path: string;
  local_base_url: string | null;
  technology_stack: string | null;
  status: string | null;
  notes: string | null;
  sync_auth_email: string | null;
  sync_auth_password: string | null;
  sync_bearer_token: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationMarkdownFile {
  id: string;
  application_id: string;
  application_name: string;
  markdown_file_name: string;
  markdown_file_path: string | null;
  markdown_content: string | null;
  last_synced_at: string | null;
  sync_status: string;
  error_message: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationSyncLog {
  id: string;
  application_id: string;
  sync_type: string;
  sync_status: string;
  message: string | null;
  created_at: string;
}

export interface ApplicationWithMarkdown extends Application {
  markdown_file: ApplicationMarkdownFile | null;
}

export interface CreateApplicationInput {
  application_name: string;
  description?: string;
  root_directory_path: string;
  local_base_url?: string;
  technology_stack?: string;
  status?: string;
  notes?: string;
}

export interface InstructionsResponse {
  application_name: string;
  description: string | null;
  local_base_url: string | null;
  markdown_content: string | null;
  last_synced_at: string | null;
  sync_status: string;
}

export interface UserSearchRoot {
  id: string;
  user_id: string;
  root_path: string;
  label: string | null;
  created_at: string;
}

export interface DiscoveredApplicationMatch {
  application_name: string;
  root_directory_path: string;
  markdown_file_path: string;
  folder_name: string;
  confidence: "exact" | "folder" | "partial";
}

export interface ApplicationRoute {
  id: string;
  application_id: string;
  route_name: string;
  route_slug: string;
  source_route: string;
  source_method: string;
  required_inputs: string | null;
  expected_output: string | null;
  central_library_role: "sync" | "trigger" | "ignore";
  proxy_path: string;
  status: string;
  synced_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface ApplicationResult {
  id: string;
  application_id: string;
  route_slug: string | null;
  external_id: string | null;
  title: string | null;
  url: string | null;
  source: string | null;
  summary: string | null;
  payload: Record<string, unknown> | null;
  collected_at: string | null;
  created_at: string;
}

export interface ResultsResponse {
  application_name: string;
  application_id: string;
  items: ApplicationResult[];
  count: number;
  last_updated_at: string | null;
}
