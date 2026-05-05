# AI Tools Directory — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a searchable web directory of AI tools with hybrid sourcing (automated ingestion + user submissions + admin curation), public browsing, submitter accounts, and a full admin dashboard.

**Architecture:** Next.js 15 App Router with TypeScript and Tailwind CSS. Supabase handles auth (magic link) and PostgreSQL database. PostgreSQL full-text search with `pg_trgm` extension. Vercel Cron triggers daily ingestion jobs. Admin routes protected by role checks in Next.js middleware + server-side.

**Tech Stack:** Next.js 15, TypeScript, Tailwind CSS, Supabase (auth + PostgreSQL), `pg_trgm`, Vercel Cron, pnpm

---

## File Structure Map

```
src/
├── app/
│   ├── layout.tsx
│   ├── page.tsx                         # Homepage
│   ├── login/
│   │   └── page.tsx
│   ├── search/
│   │   └── page.tsx
│   ├── categories/
│   │   ├── page.tsx
│   │   └── [slug]/page.tsx
│   ├── tools/
│   │   └── [slug]/page.tsx
│   ├── submit/
│   │   └── page.tsx
│   ├── admin/
│   │   ├── layout.tsx
│   │   ├── page.tsx                     # Dashboard
│   │   ├── submissions/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── ingested/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── tools/
│   │   │   └── page.tsx
│   │   ├── users/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   ├── categories/
│   │   │   └── page.tsx
│   │   ├── sources/
│   │   │   ├── page.tsx
│   │   │   └── [id]/page.tsx
│   │   └── settings/
│   │       └── page.tsx
│   └── api/
│       ├── search/route.ts
│       ├── submit/route.ts
│       ├── ingest/
│       │   ├── trigger/route.ts
│       │   └── sources/[id]/run/route.ts
│       └── admin/
│           ├── submissions/[id]/route.ts
│           ├── ingested/[id]/route.ts
│           ├── tools/route.ts
│           ├── tools/[id]/route.ts
│           ├── users/[id]/route.ts
│           ├── categories/route.ts
│           ├── categories/[id]/route.ts
│           ├── sources/route.ts
│           ├── sources/[id]/route.ts
│           └── reindex/route.ts
├── lib/
│   ├── supabase/
│   │   ├── client.ts                   # Browser client (anon key)
│   │   ├── server.ts                   # Server client (anon key, reads auth cookie)
│   │   └── admin.ts                    # Service role client (bypasses RLS)
│   ├── dao/
│   │   ├── tools.ts
│   │   ├── submissions.ts
│   │   ├── ingested.ts
│   │   ├── users.ts
│   │   ├── categories.ts
│   │   ├── sources.ts
│   │   └── audit.ts
│   ├── search.ts
│   ├── ingest/
│   │   ├── pipeline.ts
│   │   └── sources/
│   │       ├── github.ts
│   │       ├── producthunt.ts
│   │       └── directory.ts
│   ├── auth.ts
│   ├── validation.ts
│   └── types.ts
├── middleware.ts
└── components/
    ├── ui/
    │   ├── button.tsx
    │   ├── input.tsx
    │   ├── select.tsx
    │   ├── badge.tsx
    │   ├── card.tsx
    │   ├── pagination.tsx
    │   ├── modal.tsx
    │   └── toast.tsx
    ├── layout/
    │   ├── header.tsx
    │   ├── footer.tsx
    │   └── admin-sidebar.tsx
    ├── search/
    │   ├── search-bar.tsx
    │   ├── filter-panel.tsx
    │   └── tool-card.tsx
    ├── admin/
    │   ├── stats-cards.tsx
    │   ├── data-table.tsx
    │   └── review-actions.tsx
    └── tools/
        └── tool-form.tsx

supabase/
└── migrations/
    └── 001_initial_schema.sql
```

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `next.config.ts`, `tsconfig.json`, `tailwind.config.ts`, `postcss.config.mjs`, `src/app/layout.tsx`, `src/app/globals.css`, `.env.local`, `.gitignore`

- [ ] **Step 1: Create Next.js project**

```bash
cd D:\Claude\webai
pnpm create next-app@latest . --typescript --tailwind --eslint --app --src-dir --import-alias "@/*" --use-pnpm
```

- [ ] **Step 2: Install additional dependencies**

```bash
pnpm add @supabase/ssr @supabase/supabase-js
pnpm add -D supabase
```

- [ ] **Step 3: Create `.env.local`**

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>
CRON_SECRET=<random-secret-for-cron-endpoint>
```

- [ ] **Step 4: Verify dev server starts**

```bash
pnpm dev
# Visit http://localhost:3000, confirm Next.js welcome page renders
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: scaffold Next.js project with Tailwind and Supabase dependencies"
```

---

### Task 2: Database Schema & Supabase Setup

**Files:**
- Create: `supabase/migrations/001_initial_schema.sql`, `src/lib/types.ts`, `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/admin.ts`

- [ ] **Step 1: Write the migration file**

```sql
-- supabase/migrations/001_initial_schema.sql

-- Extensions
CREATE EXTENSION IF NOT EXISTS "pg_trgm";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enums
CREATE TYPE pricing_model AS ENUM ('free', 'freemium', 'paid');
CREATE TYPE tool_source AS ENUM ('ingested', 'submitted', 'manual');
CREATE TYPE submission_status AS ENUM ('pending', 'approved', 'rejected');
CREATE TYPE ingested_status AS ENUM ('pending', 'approved', 'discarded');
CREATE TYPE source_status AS ENUM ('active', 'paused', 'error');
CREATE TYPE source_run_status AS ENUM ('success', 'partial', 'failed');
CREATE TYPE user_role AS ENUM ('submitter', 'admin');
CREATE TYPE user_status AS ENUM ('active', 'suspended');

-- Categories
CREATE TABLE categories (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL UNIQUE,
  slug text NOT NULL UNIQUE,
  description text DEFAULT '',
  sort_order integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Tools (published, visible to public)
CREATE TABLE tools (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text DEFAULT '',
  url text NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  pricing_model pricing_model NOT NULL DEFAULT 'free',
  platform_web boolean DEFAULT false,
  platform_mobile boolean DEFAULT false,
  platform_desktop boolean DEFAULT false,
  platform_api boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  use_cases text[] DEFAULT '{}',
  supported_languages text[] DEFAULT '{English}',
  screenshot_url text,
  logo_url text,
  source tool_source NOT NULL DEFAULT 'manual',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Full-text search vector (auto-generated)
ALTER TABLE tools ADD COLUMN search_vector tsvector
  GENERATED ALWAYS AS (
    setweight(to_tsvector('english', coalesce(name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(tags, ' '), '')), 'C') ||
    setweight(to_tsvector('english', coalesce(array_to_string(use_cases, ' '), '')), 'C')
  ) STORED;

CREATE INDEX tools_search_idx ON tools USING GIN (search_vector);
CREATE INDEX tools_category_idx ON tools (category_id);
CREATE INDEX tools_pricing_idx ON tools (pricing_model);
CREATE INDEX tools_slug_idx ON tools (slug);
CREATE INDEX tools_name_trgm_idx ON tools USING GIN (name gin_trgm_ops);

-- Profiles (extends auth.users)
CREATE TABLE profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text,
  avatar_url text,
  role user_role NOT NULL DEFAULT 'submitter',
  status user_status NOT NULL DEFAULT 'active',
  suspended_at timestamptz,
  suspended_reason text,
  submission_count integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', NEW.email));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Tool submissions
CREATE TABLE tool_submissions (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  slug text,
  description text DEFAULT '',
  url text NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  pricing_model pricing_model NOT NULL DEFAULT 'free',
  platform_web boolean DEFAULT false,
  platform_mobile boolean DEFAULT false,
  platform_desktop boolean DEFAULT false,
  platform_api boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  use_cases text[] DEFAULT '{}',
  supported_languages text[] DEFAULT '{English}',
  screenshot_url text,
  logo_url text,
  submitter_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status submission_status NOT NULL DEFAULT 'pending',
  review_notes text,
  dedup_key text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX submissions_status_idx ON tool_submissions (status);
CREATE INDEX submissions_submitter_idx ON tool_submissions (submitter_id);

-- Ingestion sources
CREATE TABLE ingestion_sources (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  source_type text NOT NULL,
  config jsonb DEFAULT '{}',
  status source_status NOT NULL DEFAULT 'active',
  schedule text DEFAULT 'manual',
  last_run_at timestamptz,
  last_run_status source_run_status,
  tools_ingested integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Ingested tools (raw scraped data)
CREATE TABLE ingested_tools (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  name text NOT NULL,
  slug text,
  description text DEFAULT '',
  url text NOT NULL,
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  pricing_model pricing_model NOT NULL DEFAULT 'free',
  platform_web boolean DEFAULT false,
  platform_mobile boolean DEFAULT false,
  platform_desktop boolean DEFAULT false,
  platform_api boolean DEFAULT false,
  tags text[] DEFAULT '{}',
  use_cases text[] DEFAULT '{}',
  supported_languages text[] DEFAULT '{English}',
  screenshot_url text,
  logo_url text,
  source_id uuid REFERENCES ingestion_sources(id) ON DELETE SET NULL,
  raw_data jsonb DEFAULT '{}',
  dedup_key text,
  status ingested_status NOT NULL DEFAULT 'pending',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX ingested_status_idx ON ingested_tools (status);
CREATE INDEX ingested_source_idx ON ingested_tools (source_id);
CREATE UNIQUE INDEX ingested_dedup_idx ON ingested_tools (dedup_key) WHERE status = 'pending';

-- Scrape logs
CREATE TABLE scrape_logs (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  source_id uuid REFERENCES ingestion_sources(id) ON DELETE CASCADE,
  tool_name text,
  status_code integer,
  error_message text,
  created_at timestamptz DEFAULT now()
);

-- Audit log
CREATE TABLE audit_log (
  id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id uuid REFERENCES profiles(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text NOT NULL,
  target_id uuid,
  changes jsonb DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

CREATE INDEX audit_admin_idx ON audit_log (admin_id);
CREATE INDEX audit_target_idx ON audit_log (target_type, target_id);

-- Seed categories
INSERT INTO categories (name, slug, description, sort_order) VALUES
  ('Text & Writing', 'text-writing', 'AI tools for copywriting, editing, summarization, and content generation', 1),
  ('Image & Design', 'image-design', 'AI tools for image generation, editing, and graphic design', 2),
  ('Video & Animation', 'video-animation', 'AI tools for video creation, editing, and animation', 3),
  ('Audio & Voice', 'audio-voice', 'AI tools for text-to-speech, music generation, and voice cloning', 4),
  ('Code & Development', 'code-development', 'AI tools for code generation, review, and developer productivity', 5),
  ('Data & Analytics', 'data-analytics', 'AI tools for data analysis, visualization, and business intelligence', 6),
  ('Chat & Assistants', 'chat-assistants', 'AI chatbots, virtual assistants, and conversational agents', 7),
  ('Marketing & SEO', 'marketing-seo', 'AI tools for marketing automation, SEO, and social media', 8),
  ('Education & Research', 'education-research', 'AI tools for learning, tutoring, and academic research', 9),
  ('Productivity & Automation', 'productivity-automation', 'AI tools for workflow automation, scheduling, and productivity', 10),
  ('3D & Modeling', '3d-modeling', 'AI tools for 3D generation, modeling, and rendering', 11),
  ('Business & Finance', 'business-finance', 'AI tools for finance, legal, HR, and business operations', 12);
```

- [ ] **Step 2: Push migration to Supabase**

```bash
cd D:\Claude\webai
npx supabase link --project-ref <your-project-ref>
npx supabase db push
```

- [ ] **Step 3: Create types file**

```typescript
// src/lib/types.ts

export type PricingModel = 'free' | 'freemium' | 'paid';
export type ToolSource = 'ingested' | 'submitted' | 'manual';
export type SubmissionStatus = 'pending' | 'approved' | 'rejected';
export type IngestedStatus = 'pending' | 'approved' | 'discarded';
export type SourceStatus = 'active' | 'paused' | 'error';
export type SourceRunStatus = 'success' | 'partial' | 'failed';
export type UserRole = 'submitter' | 'admin';
export type UserStatus = 'active' | 'suspended';

export interface Tool {
  id: string;
  name: string;
  slug: string;
  description: string;
  url: string;
  category_id: string | null;
  category?: Category | null;
  pricing_model: PricingModel;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
  screenshot_url: string | null;
  logo_url: string | null;
  source: ToolSource;
  created_at: string;
  updated_at: string;
}

export interface ToolSubmission {
  id: string;
  name: string;
  slug: string | null;
  description: string;
  url: string;
  category_id: string | null;
  pricing_model: PricingModel;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
  screenshot_url: string | null;
  logo_url: string | null;
  submitter_id: string;
  status: SubmissionStatus;
  review_notes: string | null;
  dedup_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface IngestedTool {
  id: string;
  name: string;
  slug: string | null;
  description: string;
  url: string;
  category_id: string | null;
  pricing_model: PricingModel;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
  screenshot_url: string | null;
  logo_url: string | null;
  source_id: string | null;
  raw_data: Record<string, unknown>;
  dedup_key: string | null;
  status: IngestedStatus;
  created_at: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  status: UserStatus;
  suspended_at: string | null;
  suspended_reason: string | null;
  submission_count: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
  sort_order: number;
  created_at: string;
  updated_at: string;
}

export interface IngestionSource {
  id: string;
  name: string;
  source_type: string;
  config: Record<string, unknown>;
  status: SourceStatus;
  schedule: string;
  last_run_at: string | null;
  last_run_status: SourceRunStatus | null;
  tools_ingested: number;
  created_at: string;
  updated_at: string;
}

export interface ScrapeLog {
  id: string;
  source_id: string;
  tool_name: string | null;
  status_code: number | null;
  error_message: string | null;
  created_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string | null;
  action: string;
  target_type: string;
  target_id: string | null;
  changes: Record<string, unknown>;
  created_at: string;
}

export interface SearchParams {
  q?: string;
  category?: string;
  pricing?: PricingModel;
  platform?: 'web' | 'mobile' | 'desktop' | 'api';
  page?: number;
  limit?: number;
}

export interface SearchResult {
  tools: Tool[];
  total: number;
  page: number;
  totalPages: number;
}

export interface ToolFormData {
  name: string;
  description: string;
  url: string;
  category_id: string;
  pricing_model: PricingModel;
  platform_web: boolean;
  platform_mobile: boolean;
  platform_desktop: boolean;
  platform_api: boolean;
  tags: string[];
  use_cases: string[];
  supported_languages: string[];
}
```

- [ ] **Step 4: Create Supabase client files**

```typescript
// src/lib/supabase/client.ts
import { createBrowserClient } from '@supabase/ssr';

export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  );
}
```

```typescript
// src/lib/supabase/server.ts
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export async function createServerSupabase() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        },
      },
    }
  );
}
```

```typescript
// src/lib/supabase/admin.ts
import { createClient } from '@supabase/supabase-js';

export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  );
}
```

- [ ] **Step 5: Verify Supabase connection**

Run the dev server and verify that calling a route using `createServerSupabase()` returns data from the `categories` table (we'll test this in the next task).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add database schema, types, and Supabase client setup"
```

---

### Task 3: Auth Utilities & Middleware

**Files:**
- Create: `src/lib/auth.ts`, `src/middleware.ts`, `src/app/login/page.tsx`, `src/app/login/actions.ts`

- [ ] **Step 1: Create auth utilities**

```typescript
// src/lib/auth.ts
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { redirect } from 'next/navigation';

export async function getSession() {
  const supabase = await createServerSupabase();
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getCurrentUser() {
  const supabase = await createServerSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  return { user, profile };
}

export async function requireAuth() {
  const result = await getCurrentUser();
  if (!result) {
    redirect('/login');
  }
  return result;
}

export async function requireAdmin() {
  const result = await requireAuth();
  if (result.profile?.role !== 'admin') {
    redirect('/');
  }
  return { ...result, profile: result.profile! };
}

export async function requireSubmitter() {
  const result = await requireAuth();
  if (result.profile?.status !== 'active') {
    redirect('/suspended');
  }
  return result;
}

export function generateDedupKey(name: string, url: string): string {
  const normalizedName = name.toLowerCase().trim();
  const normalizedUrl = url.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/$/, '');
  return `${normalizedName}::${normalizedUrl}`;
}
```

- [ ] **Step 2: Create Next.js middleware**

```typescript
// src/middleware.ts
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

export async function middleware(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  // Admin routes require admin role
  if (request.nextUrl.pathname.startsWith('/admin')) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', request.nextUrl.pathname);
      return NextResponse.redirect(url);
    }

    // Role check: fetch profile from DB
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, status')
      .eq('id', user.id)
      .single();

    if (profile?.role !== 'admin') {
      return NextResponse.redirect(new URL('/', request.url));
    }

    return supabaseResponse;
  }

  // /submit route requires auth and active status
  if (request.nextUrl.pathname === '/submit') {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = '/login';
      url.searchParams.set('redirect', '/submit');
      return NextResponse.redirect(url);
    }

    const { data: profile } = await supabase
      .from('profiles')
      .select('status')
      .eq('id', user.id)
      .single();

    if (profile?.status === 'suspended') {
      return NextResponse.next(); // Let page handle the suspended UI
    }

    return supabaseResponse;
  }

  return supabaseResponse;
}

export const config = {
  matcher: ['/admin/:path*', '/submit'],
};
```

- [ ] **Step 3: Create login page**

```typescript
// src/app/login/actions.ts
'use server';

import { createServerSupabase } from '@/lib/supabase/server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';

export async function signIn(formData: FormData) {
  const email = formData.get('email') as string;
  const redirectTo = formData.get('redirectTo') as string || '/';

  if (!email) return { error: 'Email is required' };

  const supabase = await createServerSupabase();
  const origin = (await headers()).get('origin') || 'http://localhost:3000';

  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: `${origin}/auth/callback?redirect_to=${encodeURIComponent(redirectTo)}`,
    },
  });

  if (error) return { error: error.message };
  return { success: 'Check your email for the magic link' };
}
```

```tsx
// src/app/login/page.tsx
import { signIn } from './actions';

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="max-w-md w-full space-y-8 p-8 bg-white rounded-xl shadow-sm">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900">Sign in to AI Directory</h1>
          <p className="mt-2 text-sm text-gray-600">
            Enter your email to receive a magic link
          </p>
        </div>
        <form action={signIn} className="mt-8 space-y-6">
          <input type="hidden" name="redirectTo" />
          <div>
            <label htmlFor="email" className="sr-only">Email address</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              placeholder="you@example.com"
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
            />
          </div>
          <button
            type="submit"
            className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
          >
            Send magic link
          </button>
        </form>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create auth callback route**

```typescript
// src/app/auth/callback/route.ts
import { createServerSupabase } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const redirectTo = searchParams.get('redirect_to') || '/';

  if (code) {
    const supabase = await createServerSupabase();
    await supabase.auth.exchangeCodeForSession(code);
  }

  return NextResponse.redirect(new URL(redirectTo, request.url));
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add auth utilities, middleware, and login page"
```

---

### Task 4: Root Layout & Base UI Components

**Files:**
- Create: `src/app/layout.tsx` (overwrite), `src/app/globals.css` (overwrite), `src/components/ui/button.tsx`, `src/components/ui/input.tsx`, `src/components/ui/select.tsx`, `src/components/ui/badge.tsx`, `src/components/ui/card.tsx`, `src/components/layout/header.tsx`, `src/components/layout/footer.tsx`

- [ ] **Step 1: Update root layout and globals**

```tsx
// src/app/layout.tsx
import type { Metadata } from 'next';
import './globals.css';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';

export const metadata: Metadata = {
  title: 'AI Tools Directory — Discover the Best AI Tools',
  description: 'Browse, search, and discover AI tools, apps, and services from across the internet.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-gray-900 flex flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
```

```css
/* src/app/globals.css — replace the default Tailwind directives */
@tailwind base;
@tailwind components;
@tailwind utilities;
```

- [ ] **Step 2: Create UI components**

```tsx
// src/components/ui/button.tsx
import { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

const variantClasses: Record<Variant, string> = {
  primary: 'bg-indigo-600 text-white hover:bg-indigo-700',
  secondary: 'bg-gray-100 text-gray-900 hover:bg-gray-200',
  danger: 'bg-red-600 text-white hover:bg-red-700',
  ghost: 'bg-transparent text-gray-600 hover:bg-gray-100',
};

const sizeClasses: Record<Size, string> = {
  sm: 'px-2.5 py-1.5 text-xs',
  md: 'px-4 py-2 text-sm',
  lg: 'px-6 py-3 text-base',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

export function Button({ variant = 'primary', size = 'md', className = '', ...props }: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center font-medium rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    />
  );
}
```

```tsx
// src/components/ui/input.tsx
import { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input({ label, error, className = '', ...props }: InputProps) {
  return (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <input
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${error ? 'border-red-500' : ''} ${className}`}
        {...props}
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
    </div>
  );
}
```

```tsx
// src/components/ui/select.tsx
import { SelectHTMLAttributes } from 'react';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
}

export function Select({ label, options, placeholder, className = '', ...props }: SelectProps) {
  return (
    <div className="space-y-1">
      {label && <label className="block text-sm font-medium text-gray-700">{label}</label>}
      <select
        className={`w-full px-3 py-2 border border-gray-300 rounded-lg bg-white focus:ring-2 focus:ring-indigo-500 focus:border-transparent ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
    </div>
  );
}
```

```tsx
// src/components/ui/badge.tsx
type BadgeVariant = 'default' | 'success' | 'warning' | 'danger' | 'info';

const badgeColors: Record<BadgeVariant, string> = {
  default: 'bg-gray-100 text-gray-700',
  success: 'bg-green-100 text-green-700',
  warning: 'bg-yellow-100 text-yellow-700',
  danger: 'bg-red-100 text-red-700',
  info: 'bg-blue-100 text-blue-700',
};

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
}

export function Badge({ children, variant = 'default' }: BadgeProps) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${badgeColors[variant]}`}>
      {children}
    </span>
  );
}
```

```tsx
// src/components/ui/card.tsx
interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-shadow ${className}`}>
      {children}
    </div>
  );
}
```

- [ ] **Step 3: Create Header and Footer**

```tsx
// src/components/layout/header.tsx
import Link from 'next/link';
import { SearchBar } from '@/components/search/search-bar';

export function Header() {
  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="text-xl font-bold text-indigo-600 shrink-0">
          AI Directory
        </Link>
        <div className="flex-1 max-w-lg">
          <SearchBar />
        </div>
        <nav className="flex items-center gap-4 text-sm shrink-0">
          <Link href="/categories" className="text-gray-600 hover:text-gray-900">
            Categories
          </Link>
          <Link href="/submit" className="text-gray-600 hover:text-gray-900">
            Submit
          </Link>
        </nav>
      </div>
    </header>
  );
}
```

```tsx
// src/components/layout/footer.tsx
export function Footer() {
  return (
    <footer className="bg-gray-50 border-t border-gray-200 mt-16">
      <div className="max-w-7xl mx-auto px-4 py-8 text-center text-sm text-gray-500">
        AI Tools Directory &copy; {new Date().getFullYear()}
      </div>
    </footer>
  );
}
```

- [ ] **Step 4: Create SearchBar placeholder**

```tsx
// src/components/search/search-bar.tsx
'use client';

import { useRouter } from 'next/navigation';
import { useState, FormEvent } from 'react';

export function SearchBar() {
  const router = useRouter();
  const [query, setQuery] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <input
        type="search"
        placeholder="Search AI tools..."
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="w-full px-4 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
      />
    </form>
  );
}
```

- [ ] **Step 5: Verify layout renders**

Run `pnpm dev` and confirm the header, footer, and search bar appear at `http://localhost:3000`. The main area will be empty (no homepage content yet).

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add root layout, base UI components, header/footer, and search bar"
```

---

### Task 5: DAO Layer — Categories, Tools, and Search

**Files:**
- Create: `src/lib/dao/categories.ts`, `src/lib/dao/tools.ts`, `src/lib/search.ts`

- [ ] **Step 1: Write failing test file for categories DAO**

No test runner configured yet. For this project, business logic tests use `vitest`. First, set it up:

```bash
pnpm add -D vitest @vitejs/__vite-tsconfig-paths-compat
```

Then write and run the categories DAO:

```typescript
// src/lib/dao/categories.ts
import { createServerSupabase } from '@/lib/supabase/server';
import type { Category } from '@/lib/types';

export async function getCategories(): Promise<Category[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .order('sort_order', { ascending: true });

  if (error) throw new Error(`Failed to fetch categories: ${error.message}`);
  return data;
}

export async function getCategoryBySlug(slug: string): Promise<Category | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('slug', slug)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch category: ${error.message}`);
  return data;
}

export async function getCategoryById(id: string): Promise<Category | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch category: ${error.message}`);
  return data;
}
```

- [ ] **Step 2: Create tools DAO**

```typescript
// src/lib/dao/tools.ts
import { createServerSupabase } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Tool, ToolFormData } from '@/lib/types';
import { generateSlug } from '@/lib/validation';

export async function getToolsByCategory(
  categorySlug: string,
  page = 1,
  limit = 24
): Promise<{ tools: Tool[]; total: number }> {
  const supabase = await createServerSupabase();
  const offset = (page - 1) * limit;

  const { data: category } = await supabase
    .from('categories')
    .select('id')
    .eq('slug', categorySlug)
    .single();

  if (!category) return { tools: [], total: 0 };

  const { data, error, count } = await supabase
    .from('tools')
    .select('*, category:categories(*)', { count: 'exact' })
    .eq('category_id', category.id)
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch tools: ${error.message}`);
  return { tools: data as Tool[], total: count || 0 };
}

export async function getToolBySlug(slug: string): Promise<Tool | null> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tools')
    .select('*, category:categories(*)')
    .eq('slug', slug)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch tool: ${error.message}`);
  return data as Tool | null;
}

export async function getTrendingTools(limit = 12): Promise<Tool[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tools')
    .select('*, category:categories(*)')
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch trending tools: ${error.message}`);
  return data as Tool[];
}

// Admin: create tool
export async function createTool(data: ToolFormData): Promise<Tool> {
  const admin = createAdminClient();
  const slug = generateSlug(data.name);

  const { data: created, error } = await admin
    .from('tools')
    .insert({
      name: data.name,
      slug,
      description: data.description,
      url: data.url,
      category_id: data.category_id,
      pricing_model: data.pricing_model,
      platform_web: data.platform_web,
      platform_mobile: data.platform_mobile,
      platform_desktop: data.platform_desktop,
      platform_api: data.platform_api,
      tags: data.tags,
      use_cases: data.use_cases,
      supported_languages: data.supported_languages,
      source: 'manual',
    })
    .select('*, category:categories(*)')
    .single();

  if (error) throw new Error(`Failed to create tool: ${error.message}`);
  return created as Tool;
}

// Admin: update tool
export async function updateTool(id: string, data: Partial<ToolFormData>): Promise<void> {
  const admin = createAdminClient();
  const updateData: Record<string, unknown> = {};
  if (data.name !== undefined) {
    updateData.name = data.name;
    updateData.slug = generateSlug(data.name);
  }
  if (data.description !== undefined) updateData.description = data.description;
  if (data.url !== undefined) updateData.url = data.url;
  if (data.category_id !== undefined) updateData.category_id = data.category_id;
  if (data.pricing_model !== undefined) updateData.pricing_model = data.pricing_model;
  if (data.platform_web !== undefined) updateData.platform_web = data.platform_web;
  if (data.platform_mobile !== undefined) updateData.platform_mobile = data.platform_mobile;
  if (data.platform_desktop !== undefined) updateData.platform_desktop = data.platform_desktop;
  if (data.platform_api !== undefined) updateData.platform_api = data.platform_api;
  if (data.tags !== undefined) updateData.tags = data.tags;
  if (data.use_cases !== undefined) updateData.use_cases = data.use_cases;
  if (data.supported_languages !== undefined) updateData.supported_languages = data.supported_languages;
  updateData.updated_at = new Date().toISOString();

  const { error } = await admin.from('tools').update(updateData).eq('id', id);
  if (error) throw new Error(`Failed to update tool: ${error.message}`);
}

// Admin: delete tool
export async function deleteTool(id: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('tools').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete tool: ${error.message}`);
}

// Admin: list all tools with pagination
export async function getToolsAdmin(
  page = 1,
  limit = 50,
  search?: string
): Promise<{ tools: Tool[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('tools').select('*, category:categories(*)', { count: 'exact' });

  if (search) {
    query = query.ilike('name', `%${search}%`);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch tools: ${error.message}`);
  return { tools: data as Tool[], total: count || 0 };
}
```

- [ ] **Step 3: Create search module**

```typescript
// src/lib/search.ts
import { createServerSupabase } from '@/lib/supabase/server';
import type { SearchParams, SearchResult, Tool } from '@/lib/types';

export async function searchTools(params: SearchParams): Promise<SearchResult> {
  const supabase = await createServerSupabase();
  const { q, category, pricing, platform, page = 1, limit = 24 } = params;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('tools')
    .select('*, category:categories(*)', { count: 'exact' });

  if (q && q.trim()) {
    // Use PostgreSQL full-text search with trigram fallback for typo tolerance
    const tsquery = q.trim().split(/\s+/).map(w => `${w}:*`).join(' & ');
    query = query
      .or(`name.ilike.%${q.trim()}%,description.ilike.%${q.trim()}%`)
      .order('created_at', { ascending: false });
    // For relevance sorting, add ts_rank ordering when there's a query
    query = query.textSearch('search_vector', tsquery, {
      type: 'websearch',
      config: 'english',
    });
  }

  if (category) {
    const { data: cat } = await supabase
      .from('categories')
      .select('id')
      .eq('slug', category)
      .single();
    if (cat) {
      query = query.eq('category_id', cat.id);
    }
  }

  if (pricing) {
    query = query.eq('pricing_model', pricing);
  }

  if (platform) {
    const platformCol = `platform_${platform}`;
    query = query.eq(platformCol, true);
  }

  // If no text search, order by newest
  if (!q || !q.trim()) {
    query = query.order('created_at', { ascending: false });
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);

  if (error) throw new Error(`Search failed: ${error.message}`);
  return {
    tools: (data as Tool[]) || [],
    total: count || 0,
    page,
    totalPages: Math.ceil((count || 0) / limit),
  };
}
```

- [ ] **Step 4: Create validation utilities**

```typescript
// src/lib/validation.ts
import type { ToolFormData, PricingModel } from '@/lib/types';

export function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    + '-' + Date.now().toString(36);
}

export function validateUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateToolForm(data: FormData): {
  valid: boolean;
  data?: ToolFormData;
  errors?: Record<string, string>;
} {
  const errors: Record<string, string> = {};

  const name = (data.get('name') as string)?.trim();
  if (!name || name.length < 2) errors.name = 'Name must be at least 2 characters';

  const url = (data.get('url') as string)?.trim();
  if (!url || !validateUrl(url)) errors.url = 'Valid URL is required (include https://)';

  const description = (data.get('description') as string)?.trim();
  if (!description || description.length < 10) errors.description = 'Description must be at least 10 characters';

  const category_id = (data.get('category_id') as string);
  if (!category_id) errors.category_id = 'Category is required';

  const pricing_model = (data.get('pricing_model') as PricingModel);
  if (!['free', 'freemium', 'paid'].includes(pricing_model)) errors.pricing_model = 'Invalid pricing model';

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    data: {
      name,
      description,
      url,
      category_id,
      pricing_model,
      platform_web: data.get('platform_web') === 'true',
      platform_mobile: data.get('platform_mobile') === 'true',
      platform_desktop: data.get('platform_desktop') === 'true',
      platform_api: data.get('platform_api') === 'true',
      tags: (data.get('tags') as string)?.split(',').map((t: string) => t.trim()).filter(Boolean) || [],
      use_cases: (data.get('use_cases') as string)?.split(',').map((u: string) => u.trim()).filter(Boolean) || [],
      supported_languages: (data.get('supported_languages') as string)?.split(',').map((l: string) => l.trim()).filter(Boolean) || ['English'],
    },
  };
}
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add DAO layer for categories, tools, search, and validation"
```

---

### Task 6: DAO Layer — Submissions, Users, Sources, Audit

**Files:**
- Create: `src/lib/dao/submissions.ts`, `src/lib/dao/users.ts`, `src/lib/dao/sources.ts`, `src/lib/dao/audit.ts`

- [ ] **Step 1: Create submissions DAO**

```typescript
// src/lib/dao/submissions.ts
import { createAdminClient } from '@/lib/supabase/admin';
import { createServerSupabase } from '@/lib/supabase/server';
import type { ToolSubmission } from '@/lib/types';

export async function getSubmissions(
  status?: string,
  page = 1,
  limit = 50
): Promise<{ submissions: ToolSubmission[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin
    .from('tool_submissions')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false });

  if (status && status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query.range(offset, offset + limit - 1);
  if (error) throw new Error(`Failed to fetch submissions: ${error.message}`);
  return { submissions: data, total: count || 0 };
}

export async function getSubmissionById(id: string): Promise<ToolSubmission | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('tool_submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch submission: ${error.message}`);
  return data;
}

export async function getUserSubmissions(userId: string): Promise<ToolSubmission[]> {
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from('tool_submissions')
    .select('*')
    .eq('submitter_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch user submissions: ${error.message}`);
  return data;
}

export async function createSubmission(
  submitterId: string,
  formData: Record<string, unknown>
): Promise<ToolSubmission> {
  const admin = createAdminClient();
  const dedupKey = `${String(formData.name).toLowerCase().trim()}::${String(formData.url).toLowerCase().trim()}`;

  const { data, error } = await admin
    .from('tool_submissions')
    .insert({
      ...formData,
      submitter_id: submitterId,
      dedup_key: dedupKey,
      status: 'pending',
    })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to submit tool: ${error.message}`);
  return data;
}

export async function approveSubmission(id: string, adminId: string): Promise<void> {
  const admin = createAdminClient();

  const { data: submission } = await admin
    .from('tool_submissions')
    .select('*')
    .eq('id', id)
    .single();

  if (!submission) throw new Error('Submission not found');

  // Create the published tool
  const slug = submission.slug || submission.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  await admin.from('tools').insert({
    name: submission.name,
    slug,
    description: submission.description,
    url: submission.url,
    category_id: submission.category_id,
    pricing_model: submission.pricing_model,
    platform_web: submission.platform_web,
    platform_mobile: submission.platform_mobile,
    platform_desktop: submission.platform_desktop,
    platform_api: submission.platform_api,
    tags: submission.tags,
    use_cases: submission.use_cases,
    supported_languages: submission.supported_languages,
    screenshot_url: submission.screenshot_url,
    logo_url: submission.logo_url,
    source: 'submitted',
  });

  // Mark submission as approved
  await admin.from('tool_submissions').update({ status: 'approved' }).eq('id', id);

  // Increment submission count
  await admin.rpc('increment_submission_count', { user_id: submission.submitter_id });

  // Audit log
  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'approve',
    target_type: 'submission',
    target_id: id,
    changes: { status: 'approved' },
  });
}

export async function rejectSubmission(id: string, adminId: string, notes: string): Promise<void> {
  const admin = createAdminClient();
  await admin.from('tool_submissions').update({ status: 'rejected', review_notes: notes }).eq('id', id);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'reject',
    target_type: 'submission',
    target_id: id,
    changes: { status: 'rejected', notes },
  });
}
```

- [ ] **Step 2: Create users DAO**

```typescript
// src/lib/dao/users.ts
import { createAdminClient } from '@/lib/supabase/admin';
import type { Profile, UserRole, UserStatus } from '@/lib/types';

export async function getUsers(
  page = 1,
  limit = 50,
  search?: string,
  role?: UserRole,
  status?: UserStatus
): Promise<{ users: Profile[]; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('profiles').select('*', { count: 'exact' });

  if (search) {
    query = query.ilike('display_name', `%${search}%`);
  }
  if (role) {
    query = query.eq('role', role);
  }
  if (status) {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch users: ${error.message}`);
  return { users: data as Profile[], total: count || 0 };
}

export async function getUserById(id: string): Promise<Profile | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('profiles')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch user: ${error.message}`);
  return data as Profile | null;
}

export async function updateUserRole(
  userId: string,
  adminId: string,
  role: UserRole
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('profiles').update({ role }).eq('id', userId);
  if (error) throw new Error(`Failed to update user role: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'change_role',
    target_type: 'user',
    target_id: userId,
    changes: { role },
  });
}

export async function suspendUser(
  userId: string,
  adminId: string,
  reason: string
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ status: 'suspended', suspended_at: new Date().toISOString(), suspended_reason: reason })
    .eq('id', userId);
  if (error) throw new Error(`Failed to suspend user: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'suspend',
    target_type: 'user',
    target_id: userId,
    changes: { status: 'suspended', reason },
  });
}

export async function unsuspendUser(userId: string, adminId: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('profiles')
    .update({ status: 'active', suspended_at: null, suspended_reason: null })
    .eq('id', userId);
  if (error) throw new Error(`Failed to unsuspend user: ${error.message}`);

  await admin.from('audit_log').insert({
    admin_id: adminId,
    action: 'unsuspend',
    target_type: 'user',
    target_id: userId,
    changes: { status: 'active' },
  });
}
```

- [ ] **Step 3: Create sources DAO and audit DAO**

```typescript
// src/lib/dao/sources.ts
import { createAdminClient } from '@/lib/supabase/admin';
import type { IngestionSource, SourceStatus } from '@/lib/types';

export async function getSources(): Promise<IngestionSource[]> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(`Failed to fetch sources: ${error.message}`);
  return data as IngestionSource[];
}

export async function getSourceById(id: string): Promise<IngestionSource | null> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('id', id)
    .single();

  if (error && error.code !== 'PGRST116') throw new Error(`Failed to fetch source: ${error.message}`);
  return data as IngestionSource | null;
}

export async function createSource(
  name: string,
  sourceType: string,
  config: Record<string, unknown> = {}
): Promise<IngestionSource> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('ingestion_sources')
    .insert({ name, source_type: sourceType, config })
    .select('*')
    .single();

  if (error) throw new Error(`Failed to create source: ${error.message}`);
  return data as IngestionSource;
}

export async function updateSource(
  id: string,
  updates: { name?: string; config?: Record<string, unknown>; status?: SourceStatus; schedule?: string }
): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin
    .from('ingestion_sources')
    .update(updates)
    .eq('id', id);

  if (error) throw new Error(`Failed to update source: ${error.message}`);
}

export async function deleteSource(id: string): Promise<void> {
  const admin = createAdminClient();
  const { error } = await admin.from('ingestion_sources').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete source: ${error.message}`);
}

export async function getSourceLogs(
  sourceId: string,
  limit = 50
): Promise<Array<{
  id: string;
  tool_name: string | null;
  status_code: number | null;
  error_message: string | null;
  created_at: string;
}>> {
  const admin = createAdminClient();
  const { data, error } = await admin
    .from('scrape_logs')
    .select('id, tool_name, status_code, error_message, created_at')
    .eq('source_id', sourceId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Failed to fetch source logs: ${error.message}`);
  return data;
}
```

```typescript
// src/lib/dao/audit.ts
import { createAdminClient } from '@/lib/supabase/admin';

export async function getAuditLogs(
  page = 1,
  limit = 50,
  adminId?: string
): Promise<{ logs: Array<Record<string, unknown>>; total: number }> {
  const admin = createAdminClient();
  const offset = (page - 1) * limit;
  let query = admin.from('audit_log').select('*', { count: 'exact' });

  if (adminId) {
    query = query.eq('admin_id', adminId);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(`Failed to fetch audit logs: ${error.message}`);
  return { logs: data, total: count || 0 };
}

export async function getDashboardStats(): Promise<{
  totalTools: number;
  totalUsers: number;
  pendingSubmissions: number;
  pendingIngested: number;
  totalSources: number;
  activeSources: number;
}> {
  const admin = createAdminClient();

  const [tools, users, submissions, ingested, sources, activeSources] = await Promise.all([
    admin.from('tools').select('id', { count: 'exact', head: true }),
    admin.from('profiles').select('id', { count: 'exact', head: true }),
    admin.from('tool_submissions').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('ingested_tools').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
    admin.from('ingestion_sources').select('id', { count: 'exact', head: true }),
    admin.from('ingestion_sources').select('id', { count: 'exact', head: true }).eq('status', 'active'),
  ]);

  return {
    totalTools: tools.count || 0,
    totalUsers: users.count || 0,
    pendingSubmissions: submissions.count || 0,
    pendingIngested: ingested.count || 0,
    totalSources: sources.count || 0,
    activeSources: activeSources.count || 0,
  };
}
```

- [ ] **Step 4: Add the increment_submission_count RPC function as a new migration**

```sql
-- supabase/migrations/002_rpc_functions.sql
CREATE OR REPLACE FUNCTION increment_submission_count(user_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE profiles SET submission_count = submission_count + 1 WHERE id = user_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

```bash
npx supabase db push
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add submissions, users, sources, and audit DAO layer"
```

---

### Task 7: Public Pages — Homepage, Categories, Tool Detail

**Files:**
- Create: `src/app/page.tsx` (overwrite), `src/app/categories/page.tsx`, `src/app/categories/[slug]/page.tsx`, `src/app/tools/[slug]/page.tsx`, `src/components/tools/tool-card.tsx`

- [ ] **Step 1: Create tool card component**

```tsx
// src/components/tools/tool-card.tsx
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Tool } from '@/lib/types';

const pricingColor: Record<string, 'success' | 'warning' | 'default'> = {
  free: 'success',
  freemium: 'warning',
  paid: 'default',
};

export function ToolCard({ tool }: { tool: Tool }) {
  return (
    <Link href={`/tools/${tool.slug}`}>
      <Card className="p-5 h-full hover:border-indigo-300 transition-colors group">
        <div className="flex items-start gap-3 mb-3">
          {tool.logo_url && (
            <img
              src={tool.logo_url}
              alt={tool.name}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
          )}
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900 truncate group-hover:text-indigo-600 transition-colors">
              {tool.name}
            </h3>
            <p className="text-xs text-gray-500 truncate">{tool.url}</p>
          </div>
        </div>
        <p className="text-sm text-gray-600 line-clamp-2 mb-3">{tool.description}</p>
        <div className="flex flex-wrap gap-1.5">
          {tool.category && (
            <Badge variant="info">{tool.category.name}</Badge>
          )}
          <Badge variant={pricingColor[tool.pricing_model] || 'default'}>
            {tool.pricing_model}
          </Badge>
          {tool.platform_web && <Badge>Web</Badge>}
          {tool.platform_api && <Badge>API</Badge>}
          {tool.platform_mobile && <Badge>Mobile</Badge>}
        </div>
        {tool.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {tool.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-xs text-gray-400">#{tag}</span>
            ))}
          </div>
        )}
      </Card>
    </Link>
  );
}
```

- [ ] **Step 2: Create homepage**

```tsx
// src/app/page.tsx
import Link from 'next/link';
import { getCategories } from '@/lib/dao/categories';
import { getTrendingTools } from '@/lib/dao/tools';
import { ToolCard } from '@/components/tools/tool-card';
import { SearchBar } from '@/components/search/search-bar';

export default async function HomePage() {
  const [categories, trendingTools] = await Promise.all([
    getCategories(),
    getTrendingTools(12),
  ]);

  return (
    <div>
      {/* Hero */}
      <section className="bg-gradient-to-br from-indigo-50 via-white to-purple-50 py-16 sm:py-24">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold text-gray-900 mb-4">
            Discover the Best AI Tools
          </h1>
          <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
            Browse {trendingTools.length > 0 ? 'hundreds of' : ''} AI-powered tools,
            apps, and services — curated, searchable, and always up to date.
          </p>
          <div className="max-w-xl mx-auto">
            <SearchBar />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Browse by Category</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/categories/${cat.slug}`}
              className="p-4 bg-gray-50 rounded-xl text-center text-sm font-medium text-gray-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
            >
              {cat.name}
            </Link>
          ))}
        </div>
      </section>

      {/* Trending Tools */}
      <section className="max-w-7xl mx-auto px-4 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Latest Tools</h2>
          <Link href="/search" className="text-sm text-indigo-600 hover:text-indigo-700">
            View all &rarr;
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {trendingTools.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
        {trendingTools.length === 0 && (
          <p className="text-center text-gray-500 py-8">No tools added yet.</p>
        )}
      </section>
    </div>
  );
}
```

- [ ] **Step 3: Create categories listing page**

```tsx
// src/app/categories/page.tsx
import Link from 'next/link';
import { getCategories } from '@/lib/dao/categories';

export default async function CategoriesPage() {
  const categories = await getCategories();

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">All Categories</h1>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => (
          <Link
            key={cat.id}
            href={`/categories/${cat.slug}`}
            className="p-6 bg-white border border-gray-200 rounded-xl hover:border-indigo-300 hover:shadow-sm transition-all"
          >
            <h2 className="text-lg font-semibold text-gray-900 mb-2">{cat.name}</h2>
            {cat.description && (
              <p className="text-sm text-gray-600">{cat.description}</p>
            )}
          </Link>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create category detail page**

```tsx
// src/app/categories/[slug]/page.tsx
import { notFound } from 'next/navigation';
import { getCategoryBySlug } from '@/lib/dao/categories';
import { getToolsByCategory } from '@/lib/dao/tools';
import { ToolCard } from '@/components/tools/tool-card';

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) notFound();

  const { tools } = await getToolsByCategory(slug);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <h1 className="text-3xl font-bold text-gray-900 mb-2">{category.name}</h1>
      {category.description && (
        <p className="text-gray-600 mb-8">{category.description}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
      {tools.length === 0 && (
        <p className="text-center text-gray-500 py-8">No tools in this category yet.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 5: Create tool detail page**

```tsx
// src/app/tools/[slug]/page.tsx
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { getToolBySlug } from '@/lib/dao/tools';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Props {
  params: Promise<{ slug: string }>;
}

export default async function ToolDetailPage({ params }: Props) {
  const { slug } = await params;
  const tool = await getToolBySlug(slug);
  if (!tool) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <Link href="/search" className="text-sm text-indigo-600 hover:text-indigo-700 mb-6 inline-block">
        &larr; Back to search
      </Link>

      <div className="flex items-start gap-6 mb-8">
        {tool.logo_url && (
          <img src={tool.logo_url} alt={tool.name} className="w-16 h-16 rounded-xl object-cover shrink-0" />
        )}
        <div>
          <h1 className="text-3xl font-bold text-gray-900 mb-2">{tool.name}</h1>
          <div className="flex flex-wrap gap-2 mb-3">
            {tool.category && <Badge variant="info">{tool.category.name}</Badge>}
            <Badge>{tool.pricing_model}</Badge>
          </div>
          <a href={tool.url} target="_blank" rel="noopener noreferrer" className="text-sm text-gray-500 hover:text-indigo-600">
            {tool.url} &rarr;
          </a>
        </div>
      </div>

      <p className="text-gray-700 mb-6 whitespace-pre-line">{tool.description}</p>

      <div className="grid grid-cols-2 gap-6 mb-8">
        <div>
          <h2 className="font-semibold text-gray-900 mb-2">Platforms</h2>
          <div className="flex flex-wrap gap-2">
            {tool.platform_web && <Badge>Web</Badge>}
            {tool.platform_mobile && <Badge>Mobile</Badge>}
            {tool.platform_desktop && <Badge>Desktop</Badge>}
            {tool.platform_api && <Badge>API</Badge>}
          </div>
        </div>
        {tool.use_cases.length > 0 && (
          <div>
            <h2 className="font-semibold text-gray-900 mb-2">Use Cases</h2>
            <ul className="list-disc list-inside text-sm text-gray-600">
              {tool.use_cases.map((uc) => (
                <li key={uc}>{uc}</li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {tool.tags.length > 0 && (
        <div className="mb-8">
          <h2 className="font-semibold text-gray-900 mb-2">Tags</h2>
          <div className="flex flex-wrap gap-2">
            {tool.tags.map((tag) => (
              <Badge key={tag}>{tag}</Badge>
            ))}
          </div>
        </div>
      )}

      <Button size="lg" asChild>
        <a href={tool.url} target="_blank" rel="noopener noreferrer">
          Visit {tool.name} &rarr;
        </a>
      </Button>
    </div>
  );
}
```

- [ ] **Step 6: Verify pages render**

Run `pnpm dev` and navigate to:
- `http://localhost:3000` — homepage with hero, categories grid, and latest tools
- `http://localhost:3000/categories` — categories list
- `http://localhost:3000/categories/text-writing` — single category with tools

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add homepage, categories, and tool detail pages"
```

---

### Task 8: Search Page & Filter Panel

**Files:**
- Create: `src/app/search/page.tsx`, `src/components/search/filter-panel.tsx`

- [ ] **Step 1: Create search results page**

```tsx
// src/app/search/page.tsx
import { searchTools } from '@/lib/search';
import { getCategories } from '@/lib/dao/categories';
import { ToolCard } from '@/components/tools/tool-card';
import { FilterPanel } from '@/components/search/filter-panel';
import type { PricingModel } from '@/lib/types';

interface Props {
  searchParams: Promise<{
    q?: string;
    category?: string;
    pricing?: string;
    platform?: string;
    page?: string;
  }>;
}

export default async function SearchPage({ searchParams }: Props) {
  const params = await searchParams;
  const { q, category, pricing, platform, page: pageStr } = params;

  const page = parseInt(pageStr || '1', 10);
  const result = await searchTools({
    q,
    category,
    pricing: pricing as PricingModel | undefined,
    platform: platform as 'web' | 'mobile' | 'desktop' | 'api' | undefined,
    page,
    limit: 24,
  });

  const categories = await getCategories();

  const appliedFilters = [];
  if (q) appliedFilters.push(`"${q}"`);
  if (category) appliedFilters.push(`Category: ${category}`);
  if (pricing) appliedFilters.push(pricing);
  if (platform) appliedFilters.push(platform);

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex gap-8">
        {/* Sidebar */}
        <aside className="w-64 shrink-0">
          <FilterPanel
            categories={categories}
            currentQ={q}
            currentCategory={category}
            currentPricing={pricing}
            currentPlatform={platform}
          />
        </aside>

        {/* Results */}
        <div className="flex-1 min-w-0">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">
              {q ? `Results for "${q}"` : 'All AI Tools'}
            </h1>
            <p className="text-sm text-gray-500">
              {result.total} tool{result.total !== 1 ? 's' : ''} found
              {appliedFilters.length > 0 && (
                <span> &middot; Filters: {appliedFilters.join(', ')}</span>
              )}
            </p>
          </div>

          {result.tools.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
                {result.tools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} />
                ))}
              </div>

              {/* Pagination */}
              {result.totalPages > 1 && (
                <div className="flex justify-center gap-2">
                  {page > 1 && (
                    <a
                      href={`/search?${new URLSearchParams({ ...params, page: String(page - 1) })}`}
                      className="px-4 py-2 text-sm bg-white border rounded-lg hover:bg-gray-50"
                    >
                      Previous
                    </a>
                  )}
                  <span className="px-4 py-2 text-sm text-gray-500">
                    Page {result.page} of {result.totalPages}
                  </span>
                  {page < result.totalPages && (
                    <a
                      href={`/search?${new URLSearchParams({ ...params, page: String(page + 1) })}`}
                      className="px-4 py-2 text-sm bg-white border rounded-lg hover:bg-gray-50"
                    >
                      Next
                    </a>
                  )}
                </div>
              )}
            </>
          ) : (
            <div className="text-center py-16">
              <p className="text-gray-500 mb-4">No tools found matching your search.</p>
              <div className="text-sm text-gray-400 space-y-1">
                <p>Try broadening your search:</p>
                <p>- Remove some filters</p>
                <p>- Use more general keywords</p>
                <p>- <a href="/submit" className="text-indigo-600 hover:underline">Submit a tool</a> that you know about</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create filter panel component**

```tsx
// src/components/search/filter-panel.tsx
'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import type { Category } from '@/lib/types';

interface FilterPanelProps {
  categories: Category[];
  currentQ?: string;
  currentCategory?: string;
  currentPricing?: string;
  currentPlatform?: string;
}

export function FilterPanel({
  categories,
  currentQ,
  currentCategory,
  currentPricing,
  currentPlatform,
}: FilterPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  function setFilter(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete('page');
    router.push(`/search?${params.toString()}`);
  }

  return (
    <div className="space-y-6">
      {/* Categories */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Category</h3>
        <div className="space-y-1 max-h-64 overflow-y-auto">
          <button
            onClick={() => setFilter('category', '')}
            className={`block w-full text-left text-sm px-2 py-1 rounded ${
              !currentCategory ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-50'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setFilter('category', cat.slug)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                currentCategory === cat.slug
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Pricing */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Pricing</h3>
        <div className="space-y-1">
          {[
            { value: '', label: 'All' },
            { value: 'free', label: 'Free' },
            { value: 'freemium', label: 'Freemium' },
            { value: 'paid', label: 'Paid' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter('pricing', opt.value)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                currentPricing === opt.value || (!currentPricing && !opt.value)
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Platform */}
      <div>
        <h3 className="font-semibold text-gray-900 mb-2">Platform</h3>
        <div className="space-y-1">
          {[
            { value: '', label: 'All' },
            { value: 'web', label: 'Web' },
            { value: 'mobile', label: 'Mobile' },
            { value: 'desktop', label: 'Desktop' },
            { value: 'api', label: 'API' },
          ].map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter('platform', opt.value)}
              className={`block w-full text-left text-sm px-2 py-1 rounded ${
                currentPlatform === opt.value || (!currentPlatform && !opt.value)
                  ? 'bg-indigo-50 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clear all */}
      {(currentQ || currentCategory || currentPricing || currentPlatform) && (
        <button
          onClick={() => router.push('/search')}
          className="text-sm text-red-600 hover:text-red-700"
        >
          Clear all filters
        </button>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Verify search works**

Run `pnpm dev`, navigate to `http://localhost:3000/search` and verify:
- Filters panel renders with categories
- URL parameters update when selecting filters
- Clear filters button works

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add search page with filter panel and pagination"
```

---

### Task 9: Submit Flow

**Files:**
- Create: `src/app/submit/page.tsx`, `src/components/tools/tool-form.tsx`, `src/app/api/submit/route.ts`

- [ ] **Step 1: Create tool form component**

```tsx
// src/components/tools/tool-form.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import type { Category, PricingModel } from '@/lib/types';

interface ToolFormProps {
  categories: Category[];
  userStatus?: 'active' | 'suspended';
  mode?: 'submit' | 'admin_create';
}

export function ToolForm({ categories, userStatus, mode = 'submit' }: ToolFormProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (userStatus === 'suspended') {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Account Suspended</h1>
        <p className="text-gray-600">
          Your account has been suspended and you cannot submit new tools at this time.
          Please contact an administrator for more information.
        </p>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);

    const formData = new FormData(e.currentTarget);
    formData.append('tags', (e.currentTarget.elements.namedItem('tags') as HTMLInputElement)?.value || '');
    formData.append('use_cases', (e.currentTarget.elements.namedItem('use_cases') as HTMLInputElement)?.value || '');
    formData.append('supported_languages', (e.currentTarget.elements.namedItem('supported_languages') as HTMLInputElement)?.value || '');

    const res = await fetch('/api/submit', {
      method: 'POST',
      body: formData,
    });

    const json = await res.json();

    if (!res.ok) {
      setError(json.error || 'Failed to submit');
    } else {
      setSuccess('Tool submitted successfully! It will be reviewed by our team.');
      e.currentTarget.reset();
    }

    setSubmitting(false);
  }

  if (success) {
    return (
      <div className="max-w-lg mx-auto text-center py-16">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Submitted!</h1>
        <p className="text-gray-600 mb-6">{success}</p>
        <Button onClick={() => { setSuccess(''); router.push('/search'); }}>
          Browse tools
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto space-y-6">
      <h1 className="text-2xl font-bold text-gray-900">
        {mode === 'admin_create' ? 'Add New Tool' : 'Submit a Tool'}
      </h1>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      <Input label="Tool Name *" name="name" required placeholder="e.g., Midjourney" />

      <Input
        label="Website URL *"
        name="url"
        type="url"
        required
        placeholder="https://example.com"
      />

      <div className="space-y-1">
        <label className="block text-sm font-medium text-gray-700">Description *</label>
        <textarea
          name="description"
          required
          rows={4}
          placeholder="Describe what this tool does and what makes it useful..."
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
        />
      </div>

      <Select
        label="Category *"
        name="category_id"
        required
        placeholder="Select a category"
        options={categories.map((c) => ({ value: c.id, label: c.name }))}
      />

      <Select
        label="Pricing Model *"
        name="pricing_model"
        required
        options={[
          { value: 'free', label: 'Free' },
          { value: 'freemium', label: 'Freemium' },
          { value: 'paid', label: 'Paid' },
        ]}
      />

      <fieldset>
        <legend className="block text-sm font-medium text-gray-700 mb-2">Platforms</legend>
        <div className="flex flex-wrap gap-4">
          {[
            { value: 'web', label: 'Web' },
            { value: 'mobile', label: 'Mobile' },
            { value: 'desktop', label: 'Desktop' },
            { value: 'api', label: 'API' },
          ].map((p) => (
            <label key={p.value} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                name={`platform_${p.value}`}
                value="true"
                className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              {p.label}
            </label>
          ))}
        </div>
      </fieldset>

      <Input label="Tags (comma-separated)" name="tags" placeholder="e.g., image-generation, art, creative" />
      <Input label="Use Cases (comma-separated)" name="use_cases" placeholder="e.g., Creating digital art, Concept visualization" />
      <Input label="Supported Languages (comma-separated)" name="supported_languages" placeholder="English" />

      <div className="flex gap-4">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Submitting...' : 'Submit Tool'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
```

- [ ] **Step 2: Create submit page**

```tsx
// src/app/submit/page.tsx
import { getCategories } from '@/lib/dao/categories';
import { getCurrentUser } from '@/lib/auth';
import { ToolForm } from '@/components/tools/tool-form';

export default async function SubmitPage() {
  const [categories, userResult] = await Promise.all([
    getCategories(),
    getCurrentUser(),
  ]);

  return (
    <div className="max-w-7xl mx-auto px-4 py-12">
      <ToolForm
        categories={categories}
        userStatus={userResult?.profile?.status}
      />
    </div>
  );
}
```

- [ ] **Step 3: Create submit API route**

```typescript
// src/app/api/submit/route.ts
import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/auth';
import { createSubmission } from '@/lib/dao/submissions';
import { validateToolForm } from '@/lib/validation';

export async function POST(request: Request) {
  const userResult = await getCurrentUser();
  if (!userResult) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  if (userResult.profile?.status === 'suspended') {
    return NextResponse.json({ error: 'Account is suspended' }, { status: 403 });
  }

  const formData = await request.formData();
  const validation = validateToolForm(formData);

  if (!validation.valid || !validation.data) {
    return NextResponse.json({ error: 'Validation failed', errors: validation.errors }, { status: 400 });
  }

  try {
    const submission = await createSubmission(userResult.user.id, {
      name: validation.data.name,
      description: validation.data.description,
      url: validation.data.url,
      category_id: validation.data.category_id,
      pricing_model: validation.data.pricing_model,
      platform_web: validation.data.platform_web,
      platform_mobile: validation.data.platform_mobile,
      platform_desktop: validation.data.platform_desktop,
      platform_api: validation.data.platform_api,
      tags: validation.data.tags,
      use_cases: validation.data.use_cases,
      supported_languages: validation.data.supported_languages,
    });

    return NextResponse.json({ success: true, id: submission.id }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to create submission';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add tool submission form, page, and API route"
```

---

### Task 10: Admin Layout & Dashboard

**Files:**
- Create: `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/components/layout/admin-sidebar.tsx`, `src/components/admin/stats-cards.tsx`

- [ ] **Step 1: Create admin sidebar**

```tsx
// src/components/layout/admin-sidebar.tsx
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const links = [
  { href: '/admin', label: 'Dashboard', icon: '📊' },
  { href: '/admin/submissions', label: 'Submissions', icon: '📥' },
  { href: '/admin/ingested', label: 'Ingested', icon: '🔍' },
  { href: '/admin/tools', label: 'Tools', icon: '🛠️' },
  { href: '/admin/users', label: 'Users', icon: '👥' },
  { href: '/admin/categories', label: 'Categories', icon: '📂' },
  { href: '/admin/sources', label: 'Sources', icon: '⚡' },
  { href: '/admin/settings', label: 'Settings', icon: '⚙️' },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="w-56 bg-gray-900 text-white min-h-screen shrink-0">
      <div className="p-4">
        <Link href="/admin" className="text-lg font-bold text-white">
          Admin Panel
        </Link>
      </div>
      <nav className="mt-4">
        {links.map((link) => {
          const isActive = pathname === link.href || (link.href !== '/admin' && pathname.startsWith(link.href));
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${
                isActive
                  ? 'bg-indigo-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <span>{link.icon}</span>
              {link.label}
            </Link>
          );
        })}
      </nav>
      <div className="absolute bottom-4 left-4">
        <Link href="/" className="text-xs text-gray-500 hover:text-gray-300">
          &larr; Back to site
        </Link>
      </div>
    </aside>
  );
}
```

- [ ] **Step 2: Create admin layout**

```tsx
// src/app/admin/layout.tsx
import { AdminSidebar } from '@/components/layout/admin-sidebar';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex">
      <AdminSidebar />
      <div className="flex-1 min-w-0 bg-gray-50 min-h-screen">
        <div className="p-8">{children}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create admin dashboard**

```tsx
// src/app/admin/page.tsx
import { getDashboardStats } from '@/lib/dao/audit';
import { StatsCards } from '@/components/admin/stats-cards';

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Dashboard</h1>
      <StatsCards stats={stats} />
    </div>
  );
}
```

```tsx
// src/components/admin/stats-cards.tsx
interface StatsCardsProps {
  stats: {
    totalTools: number;
    totalUsers: number;
    pendingSubmissions: number;
    pendingIngested: number;
    totalSources: number;
    activeSources: number;
  };
}

export function StatsCards({ stats }: StatsCardsProps) {
  const cards = [
    { label: 'Total Tools', value: stats.totalTools, color: 'text-indigo-600' },
    { label: 'Total Users', value: stats.totalUsers, color: 'text-blue-600' },
    { label: 'Pending Submissions', value: stats.pendingSubmissions, color: 'text-yellow-600' },
    { label: 'Pending Ingested', value: stats.pendingIngested, color: 'text-orange-600' },
    { label: 'Active Sources', value: `${stats.activeSources}/${stats.totalSources}`, color: 'text-green-600' },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="bg-white rounded-xl border border-gray-200 p-5">
          <p className="text-sm text-gray-500 mb-1">{card.label}</p>
          <p className={`text-3xl font-bold ${card.color}`}>{card.value}</p>
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 4: Verify admin renders**

Run `pnpm dev`, navigate to `http://localhost:3000/admin` (must be logged in as admin user):
- Sidebar renders with all links
- Dashboard shows stats cards
- If not logged in, redirected to /login

To create first admin user, run in Supabase SQL editor:
```sql
UPDATE profiles SET role = 'admin' WHERE id = '<your-user-id>';
```

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: add admin layout, sidebar, and dashboard"
```

---

### Task 11: Admin — Submissions & Ingested Management

**Files:**
- Create: `src/app/admin/submissions/page.tsx`, `src/app/admin/submissions/[id]/page.tsx`, `src/app/admin/ingested/page.tsx`, `src/app/admin/ingested/[id]/page.tsx`, `src/app/api/admin/submissions/[id]/route.ts`, `src/app/api/admin/ingested/[id]/route.ts`, `src/components/admin/data-table.tsx`, `src/components/admin/review-actions.tsx`

- [ ] **Step 1: Create data table component**

```tsx
// src/components/admin/data-table.tsx
'use client';

interface Column<T> {
  key: string;
  header: string;
  render?: (item: T) => React.ReactNode;
}

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  getRowHref?: (item: T) => string;
}

export function DataTable<T extends Record<string, unknown>>({
  columns,
  data,
  getRowHref,
}: DataTableProps<T>) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200">
            {columns.map((col) => (
              <th key={col.key} className="text-left py-3 px-4 font-medium text-gray-600">
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((item, i) => (
            <tr
              key={String(item.id || i)}
              className={`border-b border-gray-100 ${
                getRowHref ? 'cursor-pointer hover:bg-gray-50' : ''
              }`}
              onClick={() => {
                if (getRowHref) {
                  window.location.href = getRowHref(item);
                }
              }}
            >
              {columns.map((col) => (
                <td key={col.key} className="py-3 px-4">
                  {col.render ? col.render(item) : String(item[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {data.length === 0 && (
        <p className="text-center text-gray-500 py-8">No items found.</p>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Create submissions list page**

```tsx
// src/app/admin/submissions/page.tsx
import Link from 'next/link';
import { getSubmissions } from '@/lib/dao/submissions';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

const statusColor: Record<string, 'warning' | 'success' | 'danger'> = {
  pending: 'warning',
  approved: 'success',
  rejected: 'danger',
};

export default async function SubmissionsPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = params.status || 'pending';
  const page = parseInt(params.page || '1', 10);
  const { submissions, total } = await getSubmissions(status, page);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Submissions</h1>
        <div className="flex gap-2">
          {['pending', 'approved', 'rejected', 'all'].map((s) => (
            <Link
              key={s}
              href={`/admin/submissions?status=${s}`}
              className={`px-3 py-1 text-sm rounded-lg ${
                status === s
                  ? 'bg-indigo-100 text-indigo-700 font-medium'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            {
              key: 'status',
              header: 'Status',
              render: (sub) => (
                <Badge variant={statusColor[sub.status] || 'default'}>
                  {sub.status}
                </Badge>
              ),
            },
            {
              key: 'created_at',
              header: 'Submitted',
              render: (sub) => new Date(sub.created_at).toLocaleDateString(),
            },
          ]}
          data={submissions}
          getRowHref={(sub) => `/admin/submissions/${sub.id}`}
        />
      </div>
      <p className="text-sm text-gray-500 mt-4">
        Showing {submissions.length} of {total} submissions
      </p>
    </div>
  );
}
```

- [ ] **Step 3: Create submission review page**

```tsx
// src/app/admin/submissions/[id]/page.tsx
import { notFound } from 'next/navigation';
import { getSubmissionById } from '@/lib/dao/submissions';
import { getCategories } from '@/lib/dao/categories';
import { Badge } from '@/components/ui/badge';
import { ReviewActions } from '@/components/admin/review-actions';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function SubmissionReviewPage({ params }: Props) {
  const { id } = await params;
  const submission = await getSubmissionById(id);
  if (!submission) notFound();

  const categories = await getCategories();
  const category = categories.find((c) => c.id === submission.category_id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Review Submission</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-gray-500">Name</dt>
            <dd className="font-medium">{submission.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">URL</dt>
            <dd className="font-medium break-all">
              <a href={submission.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">
                {submission.url}
              </a>
            </dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Pricing</dt>
            <dd><Badge>{submission.pricing_model}</Badge></dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Category</dt>
            <dd>{category?.name || 'N/A'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Description</dt>
            <dd className="mt-1">{submission.description}</dd>
          </div>
          {submission.tags.length > 0 && (
            <div className="col-span-2">
              <dt className="text-sm text-gray-500">Tags</dt>
              <dd className="flex gap-1 mt-1">
                {submission.tags.map((t: string) => <Badge key={t}>{t}</Badge>)}
              </dd>
            </div>
          )}
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Platforms</dt>
            <dd className="flex gap-1 mt-1">
              {submission.platform_web && <Badge>Web</Badge>}
              {submission.platform_mobile && <Badge>Mobile</Badge>}
              {submission.platform_desktop && <Badge>Desktop</Badge>}
              {submission.platform_api && <Badge>API</Badge>}
            </dd>
          </div>
        </dl>
      </div>

      {submission.status === 'pending' && (
        <ReviewActions submissionId={submission.id} />
      )}
    </div>
  );
}
```

```tsx
// src/components/admin/review-actions.tsx
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';

export function ReviewActions({ submissionId }: { submissionId: string }) {
  const router = useRouter();
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleAction(action: 'approve' | 'reject') {
    setSubmitting(true);
    const res = await fetch(`/api/admin/submissions/${submissionId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, notes }),
    });

    if (res.ok) {
      router.push('/admin/submissions');
      router.refresh();
    } else {
      const json = await res.json();
      alert(json.error || 'Action failed');
    }
    setSubmitting(false);
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-900 mb-4">Review Action</h2>
      <div className="mb-4">
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Notes (required for rejection)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          placeholder="Reason for rejection or internal notes..."
        />
      </div>
      <div className="flex gap-3">
        <Button onClick={() => handleAction('approve')} disabled={submitting}>
          {submitting ? 'Processing...' : 'Approve'}
        </Button>
        <Button
          variant="danger"
          onClick={() => handleAction('reject')}
          disabled={submitting || !notes.trim()}
        >
          {submitting ? 'Processing...' : 'Reject'}
        </Button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create submissions API route**

```typescript
// src/app/api/admin/submissions/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { approveSubmission, rejectSubmission } from '@/lib/dao/submissions';

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { profile } = await requireAdmin();
  const { id } = await params;
  const { action, notes } = await request.json();

  if (action === 'approve') {
    await approveSubmission(id, profile.id);
    return NextResponse.json({ success: true });
  }

  if (action === 'reject') {
    if (!notes || !notes.trim()) {
      return NextResponse.json({ error: 'Rejection requires a note' }, { status: 400 });
    }
    await rejectSubmission(id, profile.id, notes);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
```

- [ ] **Step 5: Create ingested tools pages and API (following same pattern as submissions)**

```tsx
// src/app/admin/ingested/page.tsx
import Link from 'next/link';
import { createAdminClient } from '@/lib/supabase/admin';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';

interface Props {
  searchParams: Promise<{ status?: string; page?: string }>;
}

export default async function IngestedPage({ searchParams }: Props) {
  const params = await searchParams;
  const status = params.status || 'pending';
  const page = parseInt(params.page || '1', 10);
  const limit = 50;
  const offset = (page - 1) * limit;

  const admin = createAdminClient();
  let query = admin.from('ingested_tools').select('*', { count: 'exact' });

  if (status !== 'all') {
    query = query.eq('status', status);
  }

  const { data, error, count } = await query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) throw new Error(error.message);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ingested Tools</h1>
        <div className="flex gap-2">
          {['pending', 'approved', 'discarded', 'all'].map((s) => (
            <Link
              key={s}
              href={`/admin/ingested?status=${s}`}
              className={`px-3 py-1 text-sm rounded-lg ${
                status === s ? 'bg-indigo-100 text-indigo-700 font-medium' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              {s.charAt(0).toUpperCase() + s.slice(1)}
            </Link>
          ))}
        </div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            {
              key: 'status',
              header: 'Status',
              render: (item) => <Badge>{item.status}</Badge>,
            },
            {
              key: 'created_at',
              header: 'Ingested',
              render: (item) => new Date(item.created_at).toLocaleDateString(),
            },
          ]}
          data={data || []}
          getRowHref={(item) => `/admin/ingested/${item.id}`}
        />
      </div>
      <p className="text-sm text-gray-500 mt-4">
        Showing {data?.length || 0} of {count || 0}
      </p>
    </div>
  );
}
```

- [ ] **Step 6: Create ingested review page and API route**

```tsx
// src/app/admin/ingested/[id]/page.tsx
import { notFound } from 'next/navigation';
import { createAdminClient } from '@/lib/supabase/admin';
import { getCategories } from '@/lib/dao/categories';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Props {
  params: Promise<{ id: string }>;
}

export default async function IngestedReviewPage({ params }: Props) {
  const { id } = await params;
  const admin = createAdminClient();
  const { data: item } = await admin.from('ingested_tools').select('*').eq('id', id).single();
  if (!item) notFound();

  const categories = await getCategories();
  const category = categories.find((c) => c.id === item.category_id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Review Ingested Tool</h1>
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <dl className="grid grid-cols-2 gap-4">
          <div>
            <dt className="text-sm text-gray-500">Name</dt>
            <dd className="font-medium">{item.name}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">URL</dt>
            <dd className="break-all"><a href={item.url} target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline">{item.url}</a></dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Category</dt>
            <dd>{category?.name || 'N/A'}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Source</dt>
            <dd>{item.source_id || 'Unknown'}</dd>
          </div>
          <div className="col-span-2">
            <dt className="text-sm text-gray-500">Description</dt>
            <dd className="mt-1">{item.description}</dd>
          </div>
        </dl>
      </div>

      {item.status === 'pending' && (
        <div className="mt-6">
          <form action={`/api/admin/ingested/${id}`} method="POST" className="space-y-4">
            <Button type="submit" name="action" value="approve">Approve</Button>
            <Button variant="danger" type="submit" name="action" value="discard">Discard</Button>
          </form>
        </div>
      )}
    </div>
  );
}
```

```typescript
// src/app/api/admin/ingested/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminCtx = await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  const admin = createAdminClient();

  if (action === 'approve') {
    const { data: item } = await admin.from('ingested_tools').select('*').eq('id', id).single();
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    const slug = (item.slug || item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + Date.now().toString(36);

    await admin.from('tools').insert({
      name: item.name, slug, description: item.description, url: item.url,
      category_id: item.category_id, pricing_model: item.pricing_model,
      platform_web: item.platform_web, platform_mobile: item.platform_mobile,
      platform_desktop: item.platform_desktop, platform_api: item.platform_api,
      tags: item.tags, use_cases: item.use_cases,
      supported_languages: item.supported_languages, source: 'ingested',
    });

    await admin.from('ingested_tools').update({ status: 'approved' }).eq('id', id);
    await admin.from('audit_log').insert({ admin_id: adminCtx.profile.id, action: 'approve_ingested', target_type: 'ingested', target_id: id, changes: { status: 'approved' } });

    return NextResponse.redirect(new URL('/admin/ingested', request.url));
  }

  if (action === 'discard') {
    await admin.from('ingested_tools').update({ status: 'discarded' }).eq('id', id);
    await admin.from('audit_log').insert({ admin_id: adminCtx.profile.id, action: 'discard_ingested', target_type: 'ingested', target_id: id, changes: { status: 'discarded' } });
    return NextResponse.redirect(new URL('/admin/ingested', request.url));
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add admin submissions and ingested management pages and APIs"
```

---

### Task 12: Admin — Tools, Users, Categories & Sources Management

**Files:**
- Create: `src/app/admin/tools/page.tsx`, `src/app/admin/users/page.tsx`, `src/app/admin/users/[id]/page.tsx`, `src/app/admin/categories/page.tsx`, `src/app/admin/sources/page.tsx`, `src/app/admin/sources/[id]/page.tsx`, `src/app/api/admin/tools/route.ts`, `src/app/api/admin/tools/[id]/route.ts`, `src/app/api/admin/users/[id]/route.ts`, `src/app/api/admin/categories/route.ts`, `src/app/api/admin/categories/[id]/route.ts`, `src/app/api/admin/sources/route.ts`, `src/app/api/admin/sources/[id]/route.ts`

- [ ] **Step 1: Create admin tools management page**

```tsx
// src/app/admin/tools/page.tsx
import { getToolsAdmin, createTool } from '@/lib/dao/tools';
import { getCategories } from '@/lib/dao/categories';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';

interface Props {
  searchParams: Promise<{ search?: string; page?: string }>;
}

export default async function ToolsAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { tools, total } = await getToolsAdmin(page, 50, sp.search);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Tools ({total})</h1>
        <a href="/admin/tools/new">
          <Button>Add Tool</Button>
        </a>
      </div>
      <form className="mb-4">
        <Input name="search" placeholder="Search tools by name..." defaultValue={sp.search} />
      </form>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'url', header: 'URL' },
            { key: 'source', header: 'Source', render: (t: Record<string, unknown>) => <Badge>{String(t.source)}</Badge> },
            { key: 'category', header: 'Category', render: (t: any) => t.category?.name || '-' },
            { key: 'created_at', header: 'Created', render: (t: Record<string, unknown>) => new Date(String(t.created_at)).toLocaleDateString() },
          ]}
          data={tools}
          getRowHref={(t: Record<string, unknown>) => `/admin/tools/${t.id}`}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create admin users management page**

```tsx
// src/app/admin/users/page.tsx
import { getUsers } from '@/lib/dao/users';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

interface Props {
  searchParams: Promise<{ search?: string; role?: string; status?: string; page?: string }>;
}

const statusColor: Record<string, 'success' | 'danger'> = { active: 'success', suspended: 'danger' };
const roleColor: Record<string, 'info' | 'warning'> = { submitter: 'info', admin: 'warning' };

export default async function UsersAdminPage({ searchParams }: Props) {
  const sp = await searchParams;
  const page = parseInt(sp.page || '1', 10);
  const { users, total } = await getUsers(page, 50, sp.search, sp.role as any, sp.status as any);

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Users ({total})</h1>
      <form className="mb-4 flex gap-3">
        <Input name="search" placeholder="Search by name..." defaultValue={sp.search} />
        <select name="role" defaultValue={sp.role || ''} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Roles</option>
          <option value="submitter">Submitter</option>
          <option value="admin">Admin</option>
        </select>
        <select name="status" defaultValue={sp.status || ''} className="px-3 py-2 border rounded-lg text-sm">
          <option value="">All Status</option>
          <option value="active">Active</option>
          <option value="suspended">Suspended</option>
        </select>
        <button type="submit" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">Filter</button>
      </form>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'display_name', header: 'Name' },
            { key: 'role', header: 'Role', render: (u: Record<string, unknown>) => <Badge variant={roleColor[String(u.role)] || 'default'}>{String(u.role)}</Badge> },
            { key: 'status', header: 'Status', render: (u: Record<string, unknown>) => <Badge variant={statusColor[String(u.status)] || 'default'}>{String(u.status)}</Badge> },
            { key: 'submission_count', header: 'Submissions' },
            { key: 'created_at', header: 'Joined', render: (u: Record<string, unknown>) => new Date(String(u.created_at)).toLocaleDateString() },
          ]}
          data={users}
          getRowHref={(u: Record<string, unknown>) => `/admin/users/${u.id}`}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Create user detail page**

```tsx
// src/app/admin/users/[id]/page.tsx
import { notFound } from 'next/navigation';
import { getUserById } from '@/lib/dao/users';
import { getUserSubmissions } from '@/lib/dao/submissions';
import { Badge } from '@/components/ui/badge';

interface Props { params: Promise<{ id: string }>; }

export default async function UserDetailPage({ params }: Props) {
  const { id } = await params;
  const user = await getUserById(id);
  if (!user) notFound();

  const submissions = await getUserSubmissions(id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{user.display_name || 'Unknown User'}</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4 mb-6">
          <div><dt className="text-sm text-gray-500">Role</dt><dd><Badge>{user.role}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Status</dt><dd><Badge variant={user.status === 'active' ? 'success' : 'danger'}>{user.status}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Submissions</dt><dd>{user.submission_count}</dd></div>
          <div><dt className="text-sm text-gray-500">Joined</dt><dd>{new Date(user.created_at).toLocaleDateString()}</dd></div>
          {user.suspended_reason && <div className="col-span-2"><dt className="text-sm text-gray-500">Suspension Reason</dt><dd>{user.suspended_reason}</dd></div>}
        </dl>

        {/* Actions */}
        <form action={`/api/admin/users/${id}`} method="POST" className="flex flex-wrap gap-3">
          {user.role !== 'admin' && (
            <button name="action" value="promote" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700">Promote to Admin</button>
          )}
          {user.role === 'admin' && (
            <button name="action" value="demote" className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm hover:bg-yellow-700">Demote to Submitter</button>
          )}
          {user.status === 'active' && (
            <button name="action" value="suspend" className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700">Suspend</button>
          )}
          {user.status === 'suspended' && (
            <button name="action" value="unsuspend" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm hover:bg-green-700">Unsuspend</button>
          )}
        </form>
      </div>

      {/* Submission History */}
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Submission History</h2>
      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {submissions.map((sub) => (
          <div key={sub.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{sub.name}</p>
              <p className="text-sm text-gray-500">{sub.url}</p>
            </div>
            <Badge>{sub.status}</Badge>
          </div>
        ))}
        {submissions.length === 0 && <p className="p-4 text-gray-500 text-sm">No submissions yet.</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Create categories admin page**

```tsx
// src/app/admin/categories/page.tsx
import { getCategories } from '@/lib/dao/categories';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default async function CategoriesAdminPage() {
  const categories = await getCategories();

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Categories</h1>

      <form action="/api/admin/categories" method="POST" className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold">Add Category</h2>
        <Input name="name" label="Name" required placeholder="e.g., Healthcare & Biotech" />
        <Input name="slug" label="Slug" required placeholder="healthcare-biotech" />
        <Input name="description" label="Description" />
        <Input name="sort_order" label="Sort Order" type="number" defaultValue="0" />
        <Button type="submit">Add Category</Button>
      </form>

      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {categories.map((cat) => (
          <div key={cat.id} className="p-4 flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-900">{cat.name}</p>
              <p className="text-sm text-gray-500">/{cat.slug} &middot; Order: {cat.sort_order}</p>
            </div>
            <form action={`/api/admin/categories/${cat.id}`} method="POST" className="flex gap-2">
              <button name="action" value="delete" className="text-sm text-red-600 hover:text-red-700">Delete</button>
            </form>
          </div>
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 5: Create sources admin pages**

```tsx
// src/app/admin/sources/page.tsx
import Link from 'next/link';
import { getSources } from '@/lib/dao/sources';
import { DataTable } from '@/components/admin/data-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default async function SourcesAdminPage() {
  const sources = await getSources();

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Ingestion Sources</h1>
        <Link href="/admin/sources/new"><Button>Add Source</Button></Link>
      </div>
      <div className="bg-white rounded-xl border border-gray-200">
        <DataTable
          columns={[
            { key: 'name', header: 'Name' },
            { key: 'source_type', header: 'Type', render: (s: Record<string, unknown>) => <Badge>{String(s.source_type)}</Badge> },
            { key: 'status', header: 'Status', render: (s: Record<string, unknown>) => <Badge variant={s.status === 'active' ? 'success' : s.status === 'paused' ? 'warning' : 'danger'}>{String(s.status)}</Badge> },
            { key: 'tools_ingested', header: 'Tools Ingested' },
            { key: 'last_run_at', header: 'Last Run', render: (s: Record<string, unknown>) => s.last_run_at ? new Date(String(s.last_run_at)).toLocaleString() : 'Never' },
          ]}
          data={sources}
          getRowHref={(s: Record<string, unknown>) => `/admin/sources/${s.id}`}
        />
      </div>
    </div>
  );
}
```

```tsx
// src/app/admin/sources/[id]/page.tsx
import { notFound } from 'next/navigation';
import { getSourceById, getSourceLogs } from '@/lib/dao/sources';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

interface Props { params: Promise<{ id: string }>; }

export default async function SourceDetailPage({ params }: Props) {
  const { id } = await params;
  const source = await getSourceById(id);
  if (!source) notFound();

  const logs = await getSourceLogs(id);

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">{source.name}</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6">
        <dl className="grid grid-cols-2 gap-4 mb-6">
          <div><dt className="text-sm text-gray-500">Type</dt><dd><Badge>{source.source_type}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Status</dt><dd><Badge variant={source.status === 'active' ? 'success' : source.status === 'paused' ? 'warning' : 'danger'}>{source.status}</Badge></dd></div>
          <div><dt className="text-sm text-gray-500">Schedule</dt><dd>{source.schedule}</dd></div>
          <div><dt className="text-sm text-gray-500">Last Run</dt><dd>{source.last_run_at ? new Date(source.last_run_at).toLocaleString() : 'Never'}</dd></div>
          <div><dt className="text-sm text-gray-500">Tools Ingested</dt><dd>{source.tools_ingested}</dd></div>
          <div><dt className="text-sm text-gray-500">Config</dt><dd className="text-xs font-mono whitespace-pre-wrap">{JSON.stringify(source.config, null, 2)}</dd></div>
        </dl>

        <form action={`/api/admin/sources/${id}`} method="POST" className="flex flex-wrap gap-3">
          {source.status === 'active' && <button name="action" value="pause" className="px-4 py-2 bg-yellow-600 text-white rounded-lg text-sm">Pause</button>}
          {source.status === 'paused' && <button name="action" value="resume" className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm">Resume</button>}
          <button name="action" value="run" className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm">Run Now</button>
          <button name="action" value="delete" className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm">Delete</button>
        </form>
      </div>

      {/* Scrape Logs */}
      <h2 className="text-lg font-semibold mb-3">Recent Scrape Logs</h2>
      <div className="bg-white rounded-xl border border-gray-200 divide-y">
        {logs.map((log) => (
          <div key={log.id} className="p-3 text-sm">
            <span className="font-medium">{log.tool_name || 'Unknown'}</span>
            {log.status_code && <span className="ml-2 text-gray-500">HTTP {log.status_code}</span>}
            {log.error_message && <span className="ml-2 text-red-600">{log.error_message}</span>}
            <span className="ml-2 text-gray-400">{new Date(log.created_at).toLocaleString()}</span>
          </div>
        ))}
        {logs.length === 0 && <p className="p-4 text-gray-500 text-sm">No logs yet.</p>}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Create admin API routes for tools, users, categories, sources**

```typescript
// src/app/api/admin/tools/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createTool } from '@/lib/dao/tools';
import { validateToolForm } from '@/lib/validation';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const validation = validateToolForm(formData);
  if (!validation.valid || !validation.data) {
    return NextResponse.json({ error: 'Validation failed', errors: validation.errors }, { status: 400 });
  }
  const tool = await createTool(validation.data);
  return NextResponse.json({ success: true, id: tool.id }, { status: 201 });
}
```

```typescript
// src/app/api/admin/tools/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateTool, deleteTool } from '@/lib/dao/tools';
import { validateToolForm } from '@/lib/validation';

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const body = await request.json();
  await updateTool(id, body);
  return NextResponse.json({ success: true });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  await deleteTool(id);
  return NextResponse.json({ success: true });
}
```

```typescript
// src/app/api/admin/users/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateUserRole, suspendUser, unsuspendUser } from '@/lib/dao/users';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  if (action === 'promote') { await updateUserRole(id, admin.profile.id, 'admin'); }
  else if (action === 'demote') { await updateUserRole(id, admin.profile.id, 'submitter'); }
  else if (action === 'suspend') { await suspendUser(id, admin.profile.id, 'Suspended by admin'); }
  else if (action === 'unsuspend') { await unsuspendUser(id, admin.profile.id); }
  else { return NextResponse.json({ error: 'Invalid action' }, { status: 400 }); }

  return NextResponse.redirect(new URL(`/admin/users/${id}`, request.url));
}
```

```typescript
// src/app/api/admin/categories/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const admin = createAdminClient();

  const { error } = await admin.from('categories').insert({
    name: formData.get('name'),
    slug: formData.get('slug'),
    description: formData.get('description') || '',
    sort_order: parseInt(String(formData.get('sort_order') || '0'), 10),
  });

  if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  return NextResponse.redirect(new URL('/admin/categories', request.url));
}
```

```typescript
// src/app/api/admin/categories/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  if (action === 'delete') {
    const admin = createAdminClient();
    const { error } = await admin.from('categories').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.redirect(new URL('/admin/categories', request.url));
}
```

```typescript
// src/app/api/admin/sources/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createSource } from '@/lib/dao/sources';

export async function POST(request: Request) {
  await requireAdmin();
  const formData = await request.formData();
  const source = await createSource(
    String(formData.get('name')),
    String(formData.get('source_type')),
    JSON.parse(String(formData.get('config') || '{}'))
  );
  return NextResponse.redirect(new URL(`/admin/sources/${source.id}`, request.url));
}
```

```typescript
// src/app/api/admin/sources/[id]/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { updateSource, deleteSource } from '@/lib/dao/sources';

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const formData = await request.formData();
  const action = formData.get('action') as string;

  if (action === 'pause') { await updateSource(id, { status: 'paused' }); }
  else if (action === 'resume') { await updateSource(id, { status: 'active' }); }
  else if (action === 'delete') { await deleteSource(id); return NextResponse.redirect(new URL('/admin/sources', request.url)); }
  else if (action === 'run') {
    // Trigger immediate run
    const res = await fetch(`${request.url.split('/api/')[0]}/api/ingest/sources/${id}/run`, {
      headers: { 'Authorization': `Bearer ${process.env.CRON_SECRET}` },
    });
  }
  else { return NextResponse.json({ error: 'Invalid action' }, { status: 400 }); }

  return NextResponse.redirect(new URL(`/admin/sources/${id}`, request.url));
}
```

- [ ] **Step 7: Commit**

```bash
git add -A
git commit -m "feat: add admin tools, users, categories, and sources management"
```

---

### Task 13: Admin Settings Page

**Files:**
- Create: `src/app/admin/settings/page.tsx`

- [ ] **Step 1: Create settings page**

```tsx
// src/app/admin/settings/page.tsx
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SettingsPage() {
  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold text-gray-900 mb-8">Settings</h1>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Homepage Curation</h2>
        <p className="text-sm text-gray-500">These settings affect what appears on the public homepage.</p>
        <Input label="Number of trending tools to show" name="trending_count" type="number" defaultValue="12" />
        <div className="text-sm text-gray-500">More settings coming in future updates — featured tools, hero text, SEO metadata.</div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 mb-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Search Index</h2>
        <p className="text-sm text-gray-500">Rebuild the PostgreSQL full-text search index if search results seem stale.</p>
        <form action="/api/admin/reindex" method="POST">
          <Button type="submit" variant="secondary">Reindex All Tools</Button>
        </form>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <h2 className="font-semibold text-gray-900">Admin Users</h2>
        <p className="text-sm text-gray-500">Manage who has admin access from the <a href="/admin/users" className="text-indigo-600 hover:underline">Users page</a>.</p>
      </div>
    </div>
  );
}
```

```typescript
// src/app/api/admin/reindex/route.ts
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { createAdminClient } from '@/lib/supabase/admin';

export async function POST() {
  await requireAdmin();
  const admin = createAdminClient();
  // Trigger a re-index by touching all tools (search_vector is GENERATED ALWAYS)
  const { error } = await admin.from('tools').update({ updated_at: new Date().toISOString() }).neq('id', '00000000-0000-0000-0000-000000000000');
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
```

- [ ] **Step 2: Commit**

```bash
git add -A
git commit -m "feat: add admin settings page and reindex endpoint"
```

---

### Task 14: Ingestion Pipeline — Source Modules

**Files:**
- Create: `src/lib/ingest/pipeline.ts`, `src/lib/ingest/sources/github.ts`, `src/lib/ingest/sources/producthunt.ts`, `src/lib/ingest/sources/directory.ts`

- [ ] **Step 1: Create ingestion pipeline**

```typescript
// src/lib/ingest/pipeline.ts
import { createAdminClient } from '@/lib/supabase/admin';
import { generateDedupKey } from '@/lib/auth';

interface IngestedToolInput {
  name: string;
  description?: string;
  url: string;
  tags?: string[];
  source_id: string;
  raw_data?: Record<string, unknown>;
}

export async function ingestTools(sourceId: string, tools: IngestedToolInput[]): Promise<{
  inserted: number;
  duplicates: number;
  errors: number;
}> {
  const admin = createAdminClient();
  let inserted = 0;
  let duplicates = 0;
  let errors = 0;

  for (const tool of tools) {
    try {
      const dedupKey = generateDedupKey(tool.name, tool.url);

      // Check duplicates in both ingested_tools and tools
      const [{ data: existingIngested }, { data: existingTools }] = await Promise.all([
        admin.from('ingested_tools').select('id').eq('dedup_key', dedupKey).maybeSingle(),
        admin.from('tools').select('id').or(`url.eq.${tool.url},name.eq.${tool.name}`).maybeSingle(),
      ]);

      if (existingIngested || existingTools) {
        duplicates++;
        continue;
      }

      const { error } = await admin.from('ingested_tools').insert({
        name: tool.name,
        description: tool.description || '',
        url: tool.url,
        tags: tool.tags || [],
        source_id: tool.source_id,
        raw_data: tool.raw_data || {},
        dedup_key: dedupKey,
        status: 'pending',
        pricing_model: 'free',
      });

      if (error) {
        await admin.from('scrape_logs').insert({
          source_id: sourceId,
          tool_name: tool.name,
          error_message: error.message,
        });
        errors++;
      } else {
        inserted++;
      }
    } catch (err) {
      await admin.from('scrape_logs').insert({
        source_id: sourceId,
        tool_name: tool.name,
        error_message: err instanceof Error ? err.message : 'Unknown error',
      });
      errors++;
    }
  }

  // Update source stats
  await admin.from('ingestion_sources').update({
    last_run_at: new Date().toISOString(),
    last_run_status: errors > inserted ? 'partial' : 'success',
    tools_ingested: admin.rpc('increment', { x: inserted }), // simplified — use raw SQL for increment
  }).eq('id', sourceId);

  // Actually do the increment properly
  if (inserted > 0) {
    await admin.rpc('increment_source_count', { source_id: sourceId, count: inserted });
  }

  return { inserted, duplicates, errors };
}
```

- [ ] **Step 2: Create GitHub trending source**

```typescript
// src/lib/ingest/sources/github.ts
interface GitHubSourceConfig {
  language?: string;
  since?: 'daily' | 'weekly' | 'monthly';
  maxRepos?: number;
}

export async function fetchGitHubTrending(config: GitHubSourceConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const { language, since = 'weekly', maxRepos = 30 } = config;

  // Use GitHub's public trending page (scrape approach) or search API
  const query = `topic:ai+topic:tool${language ? `+language:${language}` : ''}`;
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${maxRepos}`;

  const res = await fetch(url, {
    headers: {
      'Accept': 'application/vnd.github.v3+json',
      'User-Agent': 'ai-tools-directory/1.0',
    },
  });

  if (!res.ok) {
    throw new Error(`GitHub API returned ${res.status}`);
  }

  const data = await res.json();

  return (data.items || []).map((repo: any) => ({
    name: repo.name,
    description: repo.description || '',
    url: repo.html_url,
    tags: [
      ...(repo.topics || []).slice(0, 5),
      repo.language,
    ].filter(Boolean),
  }));
}
```

- [ ] **Step 3: Create Product Hunt source**

```typescript
// src/lib/ingest/sources/producthunt.ts
interface ProductHuntConfig {
  topic?: string;
  maxPosts?: number;
}

export async function fetchProductHunt(config: ProductHuntConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  const { topic = 'ai', maxPosts = 30 } = config;

  // Product Hunt GraphQL API
  const query = `
    query {
      posts(first: ${maxPosts}, topic: "${topic}", order: RANKING) {
        edges {
          node {
            name
            tagline
            website
            topics { edges { node { name } } }
            url
          }
        }
      }
    }
  `;

  const res = await fetch('https://api.producthunt.com/v2/api/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${config}`,
    },
    body: JSON.stringify({ query }),
  });

  if (!res.ok) {
    throw new Error(`Product Hunt API returned ${res.status}`);
  }

  const data = await res.json();
  const edges = data?.data?.posts?.edges || [];

  return edges.map((edge: any) => ({
    name: edge.node.name,
    description: edge.node.tagline || '',
    url: edge.node.website || edge.node.url,
    tags: (edge.node.topics?.edges || []).map((t: any) => t.node.name),
  }));
}
```

- [ ] **Step 4: Create directory scraper source**

```typescript
// src/lib/ingest/sources/directory.ts
interface DirectoryConfig {
  targetUrl: string;
  selector: string; // CSS selector for tool items
  nameSelector: string;
  urlSelector: string;
  descSelector?: string;
}

export async function scrapeDirectory(config: DirectoryConfig): Promise<Array<{
  name: string;
  description: string;
  url: string;
  tags: string[];
}>> {
  // Basic directory scraper using fetch + regex-based HTML parsing (no heavy DOM lib)
  // For production, consider cheerio or linkedom
  const res = await fetch(config.targetUrl, {
    headers: { 'User-Agent': 'ai-tools-directory/1.0' },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch ${config.targetUrl}: ${res.status}`);
  }

  const html = await res.text();

  // Simple extraction — in production use a proper HTML parser
  const results: Array<{ name: string; description: string; url: string; tags: string[] }> = [];
  const itemRegex = new RegExp(`<${config.selector}[^>]*>(.*?)</${config.selector.split(' ')[0]}>`, 'gs');
  const matches = html.matchAll(itemRegex);

  for (const match of matches) {
    const itemHtml = match[0];
    const nameMatch = itemHtml.match(new RegExp(`<${config.nameSelector}[^>]*>(.*?)</${config.nameSelector.split(' ')[0]}>`, 'i'));
    const urlMatch = itemHtml.match(/href=["']([^"']+)["']/i);
    const descMatch = config.descSelector
      ? itemHtml.match(new RegExp(`<${config.descSelector}[^>]*>(.*?)</${config.descSelector.split(' ')[0]}>`, 'i'))
      : null;

    if (nameMatch && urlMatch) {
      results.push({
        name: nameMatch[1].replace(/<[^>]+>/g, '').trim(),
        url: urlMatch[1],
        description: descMatch ? descMatch[1].replace(/<[^>]+>/g, '').trim() : '',
        tags: [],
      });
    }
  }

  return results;
}
```

- [ ] **Step 5: Add RPC for source count increment as migration**

```sql
-- supabase/migrations/003_source_functions.sql
CREATE OR REPLACE FUNCTION increment_source_count(source_id uuid, count integer)
RETURNS void AS $$
BEGIN
  UPDATE ingestion_sources
  SET tools_ingested = tools_ingested + count,
      updated_at = now()
  WHERE id = source_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

```bash
npx supabase db push
```

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: add ingestion pipeline and source modules"
```

---

### Task 15: Cron Trigger & Ingestion API Routes

**Files:**
- Create: `src/app/api/ingest/trigger/route.ts`, `src/app/api/ingest/sources/[id]/run/route.ts`, `vercel.json`

- [ ] **Step 1: Create ingestion trigger API route**

```typescript
// src/app/api/ingest/trigger/route.ts
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ingestTools } from '@/lib/ingest/pipeline';
import { fetchGitHubTrending } from '@/lib/ingest/sources/github';

export const maxDuration = 300; // 5 minutes for Vercel Pro
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  // Protect with cron secret
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const admin = createAdminClient();
  const { data: sources } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('status', 'active')
    .neq('schedule', 'manual');

  if (!sources?.length) {
    return NextResponse.json({ message: 'No active scheduled sources' });
  }

  const results: Array<{ source: string; inserted: number; duplicates: number; errors: number }> = [];

  for (const source of sources) {
    try {
      let tools: Array<{ name: string; description: string; url: string; tags: string[] }> = [];

      switch (source.source_type) {
        case 'github':
          tools = await fetchGitHubTrending(source.config as any);
          break;
        case 'producthunt':
          const { fetchProductHunt } = await import('@/lib/ingest/sources/producthunt');
          tools = await fetchProductHunt(source.config as any);
          break;
        case 'directory':
          const { scrapeDirectory } = await import('@/lib/ingest/sources/directory');
          tools = await scrapeDirectory(source.config as any);
          break;
        default:
          await admin.from('scrape_logs').insert({
            source_id: source.id,
            error_message: `Unknown source type: ${source.source_type}`,
          });
          continue;
      }

      const result = await ingestTools(source.id, tools);
      results.push({ source: source.name, ...result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      await admin.from('scrape_logs').insert({ source_id: source.id, error_message: message });
      await admin.from('ingestion_sources').update({
        last_run_status: 'failed',
        last_run_at: new Date().toISOString(),
      }).eq('id', source.id);
      results.push({ source: source.name, inserted: 0, duplicates: 0, errors: 1 });
    }
  }

  return NextResponse.json({ results });
}
```

- [ ] **Step 2: Create single source run route**

```typescript
// src/app/api/ingest/sources/[id]/run/route.ts
import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { ingestTools } from '@/lib/ingest/pipeline';

export const maxDuration = 300;
export const dynamic = 'force-dynamic';

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const authHeader = request.headers.get('authorization');
  const cronSecret = process.env.CRON_SECRET;

  // Allow either cron secret or admin session
  if (authHeader !== `Bearer ${cronSecret}`) {
    // Check admin session as fallback
    const { requireAdmin } = await import('@/lib/auth');
    try { await requireAdmin(); } catch {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
  }

  const { id } = await params;
  const admin = createAdminClient();

  const { data: source } = await admin
    .from('ingestion_sources')
    .select('*')
    .eq('id', id)
    .single();

  if (!source) return NextResponse.json({ error: 'Source not found' }, { status: 404 });

  try {
    let tools: Array<{ name: string; description: string; url: string; tags: string[] }> = [];

    switch (source.source_type) {
      case 'github': {
        const { fetchGitHubTrending } = await import('@/lib/ingest/sources/github');
        tools = await fetchGitHubTrending(source.config as any);
        break;
      }
      case 'producthunt': {
        const { fetchProductHunt } = await import('@/lib/ingest/sources/producthunt');
        tools = await fetchProductHunt(source.config as any);
        break;
      }
      case 'directory': {
        const { scrapeDirectory } = await import('@/lib/ingest/sources/directory');
        tools = await scrapeDirectory(source.config as any);
        break;
      }
      default:
        return NextResponse.json({ error: `Unknown source type: ${source.source_type}` }, { status: 400 });
    }

    const result = await ingestTools(source.id, tools);
    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    await admin.from('scrape_logs').insert({ source_id: source.id, error_message: message });
    await admin.from('ingestion_sources').update({
      last_run_status: 'failed',
      last_run_at: new Date().toISOString(),
    }).eq('id', source.id);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 3: Create Vercel config for cron**

```json
{
  "crons": [
    {
      "path": "/api/ingest/trigger",
      "schedule": "0 6 * * *"
    }
  ]
}
```

Note: The cron will run daily at 6 AM UTC. Update `schedule` in `vercel.json` as needed.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: add ingestion cron trigger, API routes, and Vercel config"
```

---

### Task 16: Final Polish & Deployment

**Files:**
- Modify: `.env.local`, `next.config.ts`

- [ ] **Step 1: Update next.config.ts for production**

```typescript
// next.config.ts
import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: '**' },
    ],
  },
  experimental: {
    serverActions: {
      bodySizeLimit: '2mb',
    },
  },
};

export default nextConfig;
```

- [ ] **Step 2: Verify all pages work end-to-end**

Run `pnpm dev` and test:
- `/` — homepage renders with categories and latest tools
- `/search` — search with filters
- `/categories` — all categories listed
- `/categories/{slug}` — single category with tools
- `/tools/{slug}` — tool detail with "Visit site" button
- `/submit` — redirects to login, auth flow works
- `/admin` — dashboard with stats
- `/admin/submissions` — filter by status, review submission
- `/admin/ingested` — review and approve/discard
- `/admin/tools` — list all, search
- `/admin/users` — list, filter, manage roles and suspensions
- `/admin/categories` — add/delete
- `/admin/sources` — add, pause/resume, view logs
- `/admin/settings` — reindex button

- [ ] **Step 3: Push to Supabase and deploy to Vercel**

```bash
# Ensure all migrations are pushed
npx supabase db push

# Deploy to Vercel
vercel
```

- [ ] **Step 4: Set environment variables in Vercel**

```
NEXT_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
CRON_SECRET=<random-secret>
```

- [ ] **Step 5: Create first admin user and seed first ingestion source**

```sql
-- In Supabase SQL Editor:
UPDATE profiles SET role = 'admin' WHERE id = '<your-user-id>';

-- Seed a GitHub source
INSERT INTO ingestion_sources (name, source_type, config, status, schedule)
VALUES ('GitHub Trending', 'github', '{"language": null, "since": "weekly", "max_repos": 30}', 'active', '0 6 * * *');
```

- [ ] **Step 6: Final commit**

```bash
git add -A
git commit -m "feat: update next config, complete final polish"
```

---

## Plan Summary

| Task | What | Files |
|------|------|-------|
| 1 | Project scaffold | package.json, configs |
| 2 | Database schema + Supabase setup | migration, types, clients |
| 3 | Auth utilities + middleware | auth.ts, middleware.ts, login page |
| 4 | Root layout + UI components | layout, header, footer, base UI |
| 5 | DAO: categories, tools, search | DAO files, search module, validation |
| 6 | DAO: submissions, users, sources, audit | Remaining DAO files |
| 7 | Public pages | Homepage, categories, tool detail |
| 8 | Search page + filters | Search page, filter panel |
| 9 | Submit flow | Submit form, page, API route |
| 10 | Admin layout + dashboard | Admin layout, sidebar, stats |
| 11 | Admin: submissions + ingested | Review pages, API routes |
| 12 | Admin: tools, users, categories, sources | CRUD pages, API routes |
| 13 | Admin: settings | Settings page, reindex API |
| 14 | Ingestion pipeline + sources | Pipeline, GitHub/PH/directory modules |
| 15 | Cron trigger + API routes | Trigger route, source run route, Vercel config |
| 16 | Final polish + deployment | Config updates, verification |