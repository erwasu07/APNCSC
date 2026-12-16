-- ============================================================================
-- CSC DOST: PRIVATE PAYMENT TRANSACTIONS LOCKDOWN MIGRATION (STAGING FIRST)
-- Project: cscdost.com
--
-- IMPORTANT:
--  1. Test on a STAGING database backup BEFORE applying to production.
--  2. Confirm all application/payment reads and writes go through the server-side
--     Express backend using SUPABASE_SERVICE_ROLE_KEY (service_role).
--  3. Do NOT replay 01_payu_payments_schema.sql against a live production DB.
-- ============================================================================

BEGIN;

-- Ensure Row Level Security is strictly enabled on payment_transactions
ALTER TABLE IF EXISTS public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Add opaque QR token, environment tag, and live capture metadata if missing
ALTER TABLE IF EXISTS public.payment_transactions
  ADD COLUMN IF NOT EXISTS payu_env text,
  ADD COLUMN IF NOT EXISTS live_captured boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS qr_token text;

CREATE INDEX IF NOT EXISTS idx_payment_transactions_qr_token
  ON public.payment_transactions (qr_token);

-- Drop permissive legacy policies that exposed payment rows to public/anon/authenticated
DROP POLICY IF EXISTS "Allow public insert on payment_transactions" ON public.payment_transactions;
DROP POLICY IF EXISTS "Allow public read own payment_transactions" ON public.payment_transactions;
DROP POLICY IF EXISTS "Allow service role update on payment_transactions" ON public.payment_transactions;
DROP POLICY IF EXISTS "Allow service role full access on payment_transactions" ON public.payment_transactions;

-- Revoke all direct table access from public, anonymous, and authenticated clients
REVOKE ALL ON TABLE public.payment_transactions FROM PUBLIC;
REVOKE ALL ON TABLE public.payment_transactions FROM anon;
REVOKE ALL ON TABLE public.payment_transactions FROM authenticated;

-- Restrict direct table privileges strictly to service_role (backend server)
GRANT ALL ON TABLE public.payment_transactions TO service_role;

CREATE POLICY "Allow service role full access on payment_transactions"
  ON public.payment_transactions
  AS PERMISSIVE
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

COMMIT;
