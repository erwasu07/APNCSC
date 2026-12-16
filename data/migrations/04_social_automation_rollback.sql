-- ============================================================================
-- CSC DOST: ROLLBACK FOR 04_social_automation.sql
--
-- WARNING:
--   1. Create a full Supabase & db.json backup BEFORE executing rollback.
--   2. This drops ONLY the 9 social_automation tables and leaves all core
--      CSC DOST tables (applications, payment_transactions, push_*, storage)
--      completely untouched.
-- ============================================================================

BEGIN;

DROP TABLE IF EXISTS public.social_audit_logs CASCADE;
DROP TABLE IF EXISTS public.social_analytics CASCADE;
DROP TABLE IF EXISTS public.social_publish_attempts CASCADE;
DROP TABLE IF EXISTS public.social_publications CASCADE;
DROP TABLE IF EXISTS public.social_publish_queue CASCADE;
DROP TABLE IF EXISTS public.social_post_templates CASCADE;
DROP TABLE IF EXISTS public.social_category_settings CASCADE;
DROP TABLE IF EXISTS public.social_settings CASCADE;
DROP TABLE IF EXISTS public.social_accounts CASCADE;

COMMIT;
