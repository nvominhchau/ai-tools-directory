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
