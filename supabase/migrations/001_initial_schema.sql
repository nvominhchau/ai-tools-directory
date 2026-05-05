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

-- Full-text search vector (trigger-maintained)
ALTER TABLE tools ADD COLUMN search_vector tsvector;

CREATE OR REPLACE FUNCTION tools_search_vector_update()
RETURNS trigger AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', coalesce(NEW.name, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(NEW.description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(array_to_string(NEW.tags, ' '), '')), 'C') ||
    setweight(to_tsvector('english', coalesce(array_to_string(NEW.use_cases, ' '), '')), 'C');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tools_search_vector_trigger
  BEFORE INSERT OR UPDATE ON tools
  FOR EACH ROW EXECUTE FUNCTION tools_search_vector_update();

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
