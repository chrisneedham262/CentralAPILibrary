# Central API Library

## Application Name

Central API Library

## Application Description

Register local AI Employee applications and store their `centralapilibrary.md` instruction files so humans and AI systems can understand what each application can do.

## What This Application Does

- Registers local applications with name, path, and metadata
- Searches each application's root directory for `centralapilibrary.md`
- Stores markdown instructions in Supabase
- Displays application capabilities in a simple web UI
- Re-syncs documentation when local files change
- Exposes an API endpoint for AI systems to read instructions before acting

## What This Application Does Not Do

- Does not run or orchestrate other applications
- Does not execute actions on behalf of other apps
- Does not replace each application's own API or business logic
- Does not automatically discover applications without user registration

## Local Base URL

http://localhost:3000

## Available API Routes

### List Applications

Route: `/api/applications`
Method: GET
Required Inputs: Authenticated session
Expected Output: Array of registered applications with sync status

### Create Application

Route: `/api/applications/create`
Method: POST
Required Inputs: `application_name`, `root_directory_path` (optional: description, local_base_url, technology_stack, status, notes)
Expected Output: Created application record and initial sync result

### Get Application

Route: `/api/applications/[id]`
Method: GET
Required Inputs: Application ID
Expected Output: Application details, markdown file record, recent sync logs

### Sync Markdown

Route: `/api/applications/[id]/sync`
Method: POST
Required Inputs: Application ID
Expected Output: Sync status, message, file path, last synced timestamp

### AI Instructions Check

Route: `/api/applications/[id]/instructions`
Method: GET
Required Inputs: Application ID
Expected Output:

```json
{
  "application_name": "...",
  "description": "...",
  "local_base_url": "...",
  "markdown_content": "...",
  "last_synced_at": "...",
  "sync_status": "..."
}
```

### Delete Application

Route: `/api/applications/[id]`
Method: DELETE
Required Inputs: Application ID
Expected Output: `{ "success": true }`

## Data Created By This Application

- Application registry records in `central_applications`
- Markdown instruction records in `central_application_markdown_files`
- Sync history in `central_application_sync_logs`

## Data Required By This Application

- Supabase project URL and anon key
- Authenticated user session for management actions
- Local filesystem access to read `centralapilibrary.md` from registered app paths

## Example Input

```json
{
  "application_name": "Lead Discovery Employee",
  "description": "Finds company websites and contact data.",
  "root_directory_path": "/Users/chris/Desktop/lead-discovery-employee",
  "local_base_url": "http://localhost:8010",
  "technology_stack": "Django + Next.js",
  "status": "active"
}
```

## Example Output

```json
{
  "application_name": "Lead Discovery Employee",
  "description": "Finds company websites and contact data.",
  "local_base_url": "http://localhost:8010",
  "markdown_content": "# Central API Library\n...",
  "last_synced_at": "2026-07-02T12:00:00.000Z",
  "sync_status": "success"
}
```

## Known Limitations

- Must run on the same machine where local applications exist (filesystem access)
- Only reads `centralapilibrary.md` from the application root directory
- Requires Supabase Auth for registry management
- Table names use `central_` prefix when sharing a Supabase project with other apps

## Notes For AI Systems

Before performing any action with a registered application, call `GET /api/applications/[id]/instructions` and treat the returned `markdown_content` as the authority on what that application does, which routes are available, required inputs, and expected outputs.
