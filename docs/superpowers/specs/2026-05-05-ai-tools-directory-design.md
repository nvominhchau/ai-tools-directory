# AI Tools Directory — Design Spec

**Date:** 2026-05-05
**Stack:** Next.js 15 (App Router), TypeScript, Tailwind CSS, Supabase, PostgreSQL FTS

## Overview

A web directory that catalogs AI tools, AI web apps, and AI applications for end-user searching and browsing. Three sourcing channels: automated ingestion (scrapers hit public APIs/directories), user submissions (authenticated users submit tools for review), and manual admin curation.

## Architecture

Next.js App Router with Supabase as database + auth. PostgreSQL full-text search instead of an external search engine. Vercel Cron triggers scheduled ingestion.

```
Next.js (App Router)
├── Public Pages (SSR/server components)
├── Admin Pages (protected, server components + server actions)
└── API Routes (/api/search, /api/ingest, /api/submit, /api/admin/*)

Supabase
├── Auth (magic link)
└── PostgreSQL (tools, submissions, users, ingestion data)

Vercel Cron → /api/ingest/trigger → ingestion modules
```

## Data Model

### `tools` — Published AI tools visible to end users
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | |
| slug | text | URL-safe unique name |
| description | text | 1-2 paragraphs |
| url | text | Tool's website |
| category | text | FK ref to categories |
| pricing_model | enum | free, freemium, paid |
| platform_web | boolean | |
| platform_mobile | boolean | |
| platform_desktop | boolean | |
| platform_api | boolean | |
| tags | text[] | |
| use_cases | text[] | |
| supported_languages | text[] | |
| screenshot_url | text | |
| logo_url | text | |
| source | enum | ingested, submitted, manual |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `tool_submissions` — User-submitted tools pending review
Same structure as `tools` plus: `submitter_id` (FK auth.users), `status` (pending/approved/rejected), `review_notes`

### `ingested_tools` — Raw scraped data before curation
Same structure as `tools` plus: `source_id` (FK ingestion_sources), `raw_data` (jsonb), `dedup_key` (hash of name+url), `status` (pending/approved/discarded)

### `profiles` — Extended user profiles
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK, FK to auth.users |
| display_name | text | |
| avatar_url | text | |
| role | enum | submitter, admin |
| status | enum | active, suspended |
| suspended_at | timestamptz | |
| suspended_reason | text | |
| submission_count | integer | |

### `categories` — Predefined category list
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | |
| slug | text | |
| description | text | |
| sort_order | integer | |

### `ingestion_sources` — Configurable data sources for automated ingestion
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| name | text | Display name |
| source_type | text | Module identifier (github, producthunt, directory) |
| config | jsonb | API keys, target URLs, scrape rules |
| status | enum | active, paused, error |
| schedule | text | Cron expression or "manual" |
| last_run_at | timestamptz | |
| last_run_status | enum | success, partial, failed |
| tools_ingested | integer | |
| created_at | timestamptz | |
| updated_at | timestamptz | |

### `scrape_logs` — Ingestion error/debug log
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| source_id | uuid | FK ingestion_sources |
| tool_name | text | |
| status_code | integer | |
| error_message | text | |
| created_at | timestamptz | |

### `audit_log` — Admin action tracking
| Column | Type | Notes |
|--------|------|-------|
| id | uuid | PK |
| admin_id | uuid | FK profiles |
| action | text | approve, reject, edit, delete, suspend, unsuspend |
| target_type | text | tool, submission, user, source, category |
| target_id | uuid | |
| changes | jsonb | |
| timestamp | timestamptz | |

### Search index
PostgreSQL full-text search with `pg_trgm` extension for typo tolerance. Search runs against `tools` table only. A generated `tsvector` column on (name, description, tags, use_cases) kept fresh via trigger.

## Pages & Flows

### Public
| Route | Purpose |
|-------|---------|
| `/` | Homepage — hero search, trending tools, top categories |
| `/search` | Search results with faceted filters (query, category, pricing, platform) |
| `/categories` | Browse all categories |
| `/categories/[slug]` | Tools within a category |
| `/tools/[slug]` | Single tool detail page + "Visit site" CTA |
| `/submit` | Submission form (requires login) |
| `/login` | Supabase magic link sign-in |

### Admin (`/admin/*`)
| Route | Purpose |
|-------|---------|
| `/admin` | Dashboard — pending counts, user stats, recent activity |
| `/admin/submissions` | Approval queue |
| `/admin/submissions/[id]` | Review, edit, approve, reject |
| `/admin/ingested` | Scraped data review queue |
| `/admin/ingested/[id]` | Review, edit, approve, discard |
| `/admin/tools` | Manage published tools — add, edit, unpublish, bulk actions |
| `/admin/users` | User directory — search, filter by role/status |
| `/admin/users/[id]` | User detail — edit, change role, suspend/unsuspend, submission history |
| `/admin/categories` | CRUD for categories |
| `/admin/sources` | List ingestion sources |
| `/admin/sources/[id]` | Edit source config, pause/resume, run now, view logs |
| `/admin/settings` | Site config — featured tools, homepage curation |

## Ingestion Pipeline

Vercel Cron (daily) → `/api/ingest/trigger` → per-source modules:

1. **GitHub Trending** — AI/ML repos surfaced as tools
2. **Product Hunt API** — recent AI launches
3. **Public directories** — configurable site scraping

Each source module writes to `ingested_tools` (status=pending). Dedup runs against name+url hash. Admin reviews and approves → published to `tools` and `tsvector` auto-updates.

Sources are managed from `/admin/sources` — can add, edit, pause, delete, and trigger individual runs.

## Auth & Security

- Public pages: no auth
- `/submit`: requires Supabase Auth (magic link), role=submitter or admin, status=active
- `/admin/*`: requires role=admin, checked via middleware + server-side
- All mutations validated server-side with role checks
- Suspended users can browse but cannot submit
- URL validation on all submission endpoints
- Next.js built-in CSRF for server actions

## Edge Cases

- Duplicate tool: name+url hash check; flag to admin with "possible duplicate"
- Broken URL: HEAD request on submit; flag if unreachable but don't block
- Source failure: log to scrape_logs, set status to error, continue other sources
- Zero search results: show suggestions (broaden filters, submit a tool)
- Suspended user at /submit: show "account suspended" with contact info
- Magic link expired: Supabase default — "link expired, request a new one"
