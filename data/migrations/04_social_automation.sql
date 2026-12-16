-- ============================================================================
-- CSC DOST: ADVANCED SOCIAL MEDIA AUTOMATION SYSTEM (ADDITIVE MIGRATION)
-- Migration: 04_social_automation.sql
-- Project: cscdost.com
--
-- SAFETY GUARANTEES:
--   1. Strictly additive & idempotent (safe to re-run; never drops existing tables).
--   2. Server-only RLS: Direct access via `anon` and `authenticated` is REVOKED.
--      All reads/writes go exclusively through the Express backend using
--      SUPABASE_SERVICE_ROLE_KEY (`service_role`).
--   3. Encrypted OAuth tokens live ONLY in `social_accounts` and are never exposed
--      via frontend queries or Supabase Realtime.
-- ============================================================================

BEGIN;

-- 1. Connected Social Media Accounts (Facebook Pages + Future Extensible Platforms)
CREATE TABLE IF NOT EXISTS public.social_accounts (
  id text PRIMARY KEY,
  platform text NOT NULL DEFAULT 'facebook',
  external_account_id text NOT NULL,
  account_name text NOT NULL,
  account_username text,
  account_url text,
  picture_url text,
  category_label text,
  granted_scopes text[] NOT NULL DEFAULT ARRAY[]::text[],
  page_tasks text[] NOT NULL DEFAULT ARRAY[]::text[],
  supports_publishing boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'reauth_required', 'disconnected')),
  pause_reason text,
  encrypted_token text NOT NULL,
  token_iv text NOT NULL,
  token_auth_tag text NOT NULL,
  token_key_version text NOT NULL DEFAULT 'v1',
  token_fingerprint text NOT NULL,
  token_expires_at timestamptz,
  token_last_verified_at timestamptz,
  last_connection_check_at timestamptz,
  last_successful_publish_at timestamptz,
  connected_by text,
  connected_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

CREATE UNIQUE INDEX IF NOT EXISTS uidx_social_accounts_platform_ext_active
  ON public.social_accounts (platform, external_account_id)
  WHERE deleted_at IS NULL AND status <> 'disconnected';

CREATE INDEX IF NOT EXISTS idx_social_accounts_status
  ON public.social_accounts (platform, status);

-- 2. Master Automation & Platform Settings (Singleton config row id = 'default')
CREATE TABLE IF NOT EXISTS public.social_settings (
  id text PRIMARY KEY DEFAULT 'default',
  master_automation_enabled boolean NOT NULL DEFAULT false,
  facebook_auto_publish_enabled boolean NOT NULL DEFAULT false,
  manual_posts_auto_share boolean NOT NULL DEFAULT false,
  auto_posts_auto_share boolean NOT NULL DEFAULT false,
  ai_caption_generation boolean NOT NULL DEFAULT true,
  automatic_hashtags boolean NOT NULL DEFAULT true,
  include_featured_image boolean NOT NULL DEFAULT true,
  include_website_link boolean NOT NULL DEFAULT true,
  automatic_retry boolean NOT NULL DEFAULT true,
  require_admin_approval boolean NOT NULL DEFAULT true,
  scheduled_publishing boolean NOT NULL DEFAULT true,
  breaking_news_priority boolean NOT NULL DEFAULT true,
  duplicate_prevention boolean NOT NULL DEFAULT true,
  default_language text NOT NULL DEFAULT 'en' CHECK (default_language IN ('en', 'hi', 'ur', 'hinglish')),
  default_style text NOT NULL DEFAULT 'professional',
  default_publish_format text NOT NULL DEFAULT 'link' CHECK (default_publish_format IN ('link', 'image')),
  utm_tracking_enabled boolean NOT NULL DEFAULT true,
  utm_campaign text NOT NULL DEFAULT 'auto_publish',
  publishing_window_start_ist text NOT NULL DEFAULT '08:00',
  publishing_window_end_ist text NOT NULL DEFAULT '22:00',
  min_interval_minutes integer NOT NULL DEFAULT 15 CHECK (min_interval_minutes >= 1),
  max_automated_posts_per_day integer NOT NULL DEFAULT 10 CHECK (max_automated_posts_per_day >= 1 AND max_automated_posts_per_day <= 100),
  log_retention_days integer NOT NULL DEFAULT 90 CHECK (log_retention_days >= 7),
  dry_run_mode boolean NOT NULL DEFAULT false,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Category-Wise Publishing Preferences (Mapped to real website category IDs)
CREATE TABLE IF NOT EXISTS public.social_category_settings (
  category_id text PRIMARY KEY,
  category_label text NOT NULL,
  enabled boolean NOT NULL DEFAULT false,
  permanently_excluded boolean NOT NULL DEFAULT false,
  exclusion_reason text,
  custom_schedule_enabled boolean NOT NULL DEFAULT false,
  preferred_slots_ist text[] NOT NULL DEFAULT ARRAY[]::text[],
  default_language text CHECK (default_language IN ('en', 'hi', 'ur', 'hinglish')),
  default_style text,
  is_system_discovered boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Customizable Caption Templates per Category & Language
CREATE TABLE IF NOT EXISTS public.social_post_templates (
  id text PRIMARY KEY,
  category_id text NOT NULL,
  language text NOT NULL DEFAULT 'en' CHECK (language IN ('en', 'hi', 'ur', 'hinglish')),
  style text NOT NULL DEFAULT 'professional',
  headline_prefix text NOT NULL DEFAULT '📢',
  template_body text NOT NULL,
  cta_text text NOT NULL DEFAULT '👇 Check complete details and official notification',
  default_hashtags text[] NOT NULL DEFAULT ARRAY['#CSCDost', '#JammuAndKashmir', '#GovtJobs']::text[],
  is_active boolean NOT NULL DEFAULT true,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX IF NOT EXISTS uidx_social_templates_cat_lang
  ON public.social_post_templates (category_id, language);

-- 5. Persistent Background Publishing Queue (with Atomic Locking & Retry Scheduling)
CREATE TABLE IF NOT EXISTS public.social_publish_queue (
  id text PRIMARY KEY,
  job_id text NOT NULL UNIQUE,
  website_article_id text NOT NULL,
  article_title text NOT NULL,
  article_category text NOT NULL,
  article_published_at timestamptz,
  connected_account_id text NOT NULL REFERENCES public.social_accounts(id) ON DELETE CASCADE,
  platform text NOT NULL DEFAULT 'facebook',
  publish_mode text NOT NULL DEFAULT 'auto' CHECK (publish_mode IN ('auto', 'manual')),
  trigger_source text NOT NULL DEFAULT 'auto_sync',
  canonical_url text NOT NULL,
  share_url text NOT NULL,
  featured_image_url text,
  post_format text NOT NULL DEFAULT 'link' CHECK (post_format IN ('link', 'image')),
  caption_text text NOT NULL,
  caption_language text NOT NULL DEFAULT 'en',
  caption_style text NOT NULL DEFAULT 'professional',
  ai_generated boolean NOT NULL DEFAULT false,
  ai_fact_conflict boolean NOT NULL DEFAULT false,
  ai_conflict_reason text,
  content_fingerprint text NOT NULL,
  is_urgent boolean NOT NULL DEFAULT false,
  status text NOT NULL DEFAULT 'pending_approval' CHECK (
    status IN (
      'pending_approval',
      'scheduled',
      'paused',
      'processing',
      'retry_scheduled',
      'reconciliation_required',
      'published',
      'failed',
      'cancelled',
      'rejected'
    )
  ),
  scheduled_for timestamptz NOT NULL DEFAULT now(),
  locked_by text,
  locked_at timestamptz,
  retry_count integer NOT NULL DEFAULT 0,
  max_retries integer NOT NULL DEFAULT 3,
  next_retry_at timestamptz,
  last_error_code text,
  last_error_message text,
  last_error_classification text,
  recommended_fix text,
  approved_by text,
  approved_at timestamptz,
  created_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Strict DB-level duplicate prevention: max 1 active/non-cancelled auto job per article + account + platform
CREATE UNIQUE INDEX IF NOT EXISTS uidx_social_queue_auto_active
  ON public.social_publish_queue (website_article_id, connected_account_id, platform)
  WHERE publish_mode = 'auto' AND status NOT IN ('cancelled', 'rejected');

CREATE INDEX IF NOT EXISTS idx_social_queue_worker_due
  ON public.social_publish_queue (status, scheduled_for, is_urgent DESC)
  WHERE status IN ('scheduled', 'retry_scheduled', 'reconciliation_required');

CREATE INDEX IF NOT EXISTS idx_social_queue_article_status
  ON public.social_publish_queue (website_article_id, status);

-- 6. Immutable Live Publications Ledger (Database Unique Constraint for Zero Duplicates)
CREATE TABLE IF NOT EXISTS public.social_publications (
  id text PRIMARY KEY,
  queue_item_id text REFERENCES public.social_publish_queue(id) ON DELETE SET NULL,
  job_id text NOT NULL UNIQUE,
  website_article_id text NOT NULL,
  article_title text NOT NULL,
  article_category text NOT NULL,
  canonical_url text NOT NULL,
  share_url text NOT NULL,
  featured_image_url text,
  connected_account_id text NOT NULL REFERENCES public.social_accounts(id) ON DELETE RESTRICT,
  account_name text NOT NULL,
  platform text NOT NULL DEFAULT 'facebook',
  publish_mode text NOT NULL DEFAULT 'auto' CHECK (publish_mode IN ('auto', 'manual')),
  post_format text NOT NULL DEFAULT 'link' CHECK (post_format IN ('link', 'image')),
  caption_snapshot text NOT NULL,
  content_fingerprint text NOT NULL,
  external_post_id text,
  external_permalink text,
  reconciled_from_timeout boolean NOT NULL DEFAULT false,
  is_test_post boolean NOT NULL DEFAULT false,
  published_by text,
  published_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz
);

-- Hard DB guarantee: One automatic publication per verified article per connected Page
CREATE UNIQUE INDEX IF NOT EXISTS uidx_social_pub_auto_article_acct
  ON public.social_publications (website_article_id, connected_account_id, platform)
  WHERE publish_mode = 'auto' AND is_test_post = false AND deleted_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uidx_social_pub_ext_post_id
  ON public.social_publications (platform, external_post_id)
  WHERE external_post_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_social_pub_published_at
  ON public.social_publications (published_at DESC);

CREATE INDEX IF NOT EXISTS idx_social_pub_category
  ON public.social_publications (article_category, published_at DESC);

-- 7. Publish Attempts Log (Per-Attempt Diagnostics, Safe Non-Secret Audit)
CREATE TABLE IF NOT EXISTS public.social_publish_attempts (
  id text PRIMARY KEY,
  queue_item_id text NOT NULL REFERENCES public.social_publish_queue(id) ON DELETE CASCADE,
  attempt_number integer NOT NULL,
  worker_id text NOT NULL,
  http_status integer,
  platform_error_code text,
  platform_error_subcode text,
  error_classification text CHECK (
    error_classification IN ('success', 'transient', 'permanent_auth', 'policy_content', 'ambiguous_timeout', 'validation')
  ),
  retry_after_seconds integer,
  outcome text NOT NULL CHECK (outcome IN ('succeeded', 'failed', 'reconciliation_required', 'reconciled_existing')),
  error_message text,
  attempted_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_social_attempts_queue
  ON public.social_publish_attempts (queue_item_id, attempt_number DESC);

-- 8. Cached Platform Analytics (Strictly from Verified Meta Graph API; Null when Unavailable)
CREATE TABLE IF NOT EXISTS public.social_analytics (
  publication_id text PRIMARY KEY REFERENCES public.social_publications(id) ON DELETE CASCADE,
  external_post_id text,
  insights_available boolean NOT NULL DEFAULT false,
  unavailable_reason text,
  reach integer,
  impressions integer,
  engagement integer,
  reactions integer,
  comments integer,
  shares integer,
  link_clicks integer,
  last_synced_at timestamptz NOT NULL DEFAULT now()
);

-- 9. Administrative & System Audit Logs
CREATE TABLE IF NOT EXISTS public.social_audit_logs (
  id text PRIMARY KEY,
  action text NOT NULL,
  actor text NOT NULL,
  platform text DEFAULT 'facebook',
  target_id text,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_social_audit_created_at
  ON public.social_audit_logs (created_at DESC);

-- ============================================================================
-- STRICT ROW LEVEL SECURITY (SERVICE ROLE ONLY - ZERO CLIENT/ANON EXPOSURE)
-- ============================================================================
DO $$
DECLARE
  tbl text;
  social_tables text[] := ARRAY[
    'social_accounts',
    'social_settings',
    'social_category_settings',
    'social_post_templates',
    'social_publish_queue',
    'social_publications',
    'social_publish_attempts',
    'social_analytics',
    'social_audit_logs'
  ];
BEGIN
  FOREACH tbl IN ARRAY social_tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM PUBLIC;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon;', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM authenticated;', tbl);
    EXECUTE format('GRANT ALL ON TABLE public.%I TO service_role;', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "Allow service role full access on %s" ON public.%I;', tbl, tbl);
    EXECUTE format(
      'CREATE POLICY "Allow service role full access on %s" ON public.%I AS PERMISSIVE FOR ALL TO service_role USING (true) WITH CHECK (true);',
      tbl,
      tbl
    );
  END LOOP;
END $$;

-- Seed safe default settings row (Master OFF, Facebook Auto OFF, Approval ON, Dup Prevention ON)
INSERT INTO public.social_settings (id)
VALUES ('default')
ON CONFLICT (id) DO NOTHING;

COMMIT;
