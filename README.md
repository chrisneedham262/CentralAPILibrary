# Central API Library

A simple local-first registry for AI Employee applications. Register local apps, read their `centralapilibrary.md` instruction files, store the documentation in Supabase, and expose it to humans and AI systems.

## What it does

1. Register local applications (name, root path, metadata)
2. Find and read `centralapilibrary.md` from each app's root directory
3. Store markdown instructions in Supabase
4. View capabilities in a clean web UI
5. Re-sync documentation when files change
6. Provide an AI-readable instructions endpoint

## Stack

- Next.js (App Router)
- Supabase (Auth + Postgres)
- Node.js filesystem access for local markdown files

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure Supabase

Copy the example env file and add your Supabase credentials:

```bash
cp .env.local.example .env.local
```

Run the migration in `supabase/migrations/001_central_api_library.sql` on your Supabase project (SQL Editor or CLI).

> **Note:** Tables use a `central_` prefix (`central_applications`, etc.) to avoid conflicts if you share a Supabase project with other apps.

### 3. Enable Supabase Auth

In your Supabase dashboard, enable Email auth and create a user (or sign up via `/signup`).

### 4. Run locally

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

| Route | Description |
|-------|-------------|
| `/dashboard` | Overview of registered apps and sync status |
| `/applications` | List all applications |
| `/applications/new` | Register a new application (use **Data** to discover + auto-fill) |
| `/settings` | Configure search folders for discovering local apps |
| `/applications/[id]` | Application detail, markdown view, sync |

## API Routes

| Method | Route | Description |
|--------|-------|-------------|
| `POST` | `/api/applications/create` | Register application + initial sync |
| `GET` | `/api/applications` | List all applications |
| `GET` | `/api/applications/[id]` | Get application details |
| `POST` | `/api/applications/[id]/sync` | Re-read `centralapilibrary.md` |
| `GET` | `/api/applications/[id]/instructions` | AI instructions endpoint (public) |
| `POST` | `/api/applications/discover` | Find apps by name in search folders |
| `POST` | `/api/applications/parse-instructions` | Discover (if needed) + parse `centralapilibrary.md` |
| `GET` | `/api/settings/search-roots` | List user + default search folders |
| `POST` | `/api/settings/search-roots` | Add a search folder |
| `DELETE` | `/api/settings/search-roots/[id]` | Remove a search folder |
| `DELETE` | `/api/applications/[id]` | Remove application |
| `POST` | `/api/applications/[id]/sync-live` | Pull live data from local app into Supabase |

Set `ALLOW_LOCAL_SYNC=true` in `.env.local` so local apps can trigger sync-live automatically (same as the Sync to Live Site button). Requires `SUPABASE_SERVICE_ROLE_KEY`.

## Discovering applications

The **Data** button finds apps without hardcoded paths:

1. Resolves search folders from your saved settings, `APP_SEARCH_ROOTS`, and machine defaults (`Desktop`, `Documents`, `Projects`, etc.) via `os.homedir()`
2. Scans those folders for `centralapilibrary.md`
3. Matches the name you typed against the `## Application Name` section (and folder name as fallback)
4. Auto-fills the form, including the discovered root directory path

The **Data** button uses a two-step search:

1. **Shallow search** — scans your configured/default folders (Desktop, Documents, Projects, etc.)
2. **Deep search** — if nothing is found, searches additional folders (Downloads, Developer, code, repos, etc.) and looks inside nested subfolders up to 5 levels deep

Add custom search folders in **Settings** if your apps live outside the defaults.

## centralapilibrary.md

Every local AI Employee application should include a `centralapilibrary.md` file in its root directory. Use the template at:

```
templates/centralapilibrary.md
```

## AI Usage

Before acting on a registered application, an AI system should call:

```
GET /api/applications/{id}/instructions
```

The `markdown_content` field is the authority on what the application can do.

## Philosophy

This app does one thing well: **store and expose instruction files for local AI Employee applications.** It does not orchestrate, control, or run other apps.
