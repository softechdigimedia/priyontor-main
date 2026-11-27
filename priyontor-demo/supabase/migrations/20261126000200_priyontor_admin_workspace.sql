-- Priyontor Admin workspace additions.
-- Core catalogue, order, role, review, coupon, tax and shipping tables already exist
-- in the base migrations. This migration adds secure admin access to enquiries
-- and a minimal audit trail for administrative actions.

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins can read admin audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can read admin audit logs"
  ON public.admin_audit_logs FOR SELECT
  USING (public.is_admin_or_manager(auth.uid()));

DROP POLICY IF EXISTS "Admins can create admin audit logs" ON public.admin_audit_logs;
CREATE POLICY "Admins can create admin audit logs"
  ON public.admin_audit_logs FOR INSERT
  WITH CHECK (public.is_admin_or_manager(auth.uid()) AND actor_user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_created_at
  ON public.admin_audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_audit_logs_entity
  ON public.admin_audit_logs(entity_type, entity_id);

ALTER TABLE public.contact_inquiries ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'new';
ALTER TABLE public.contact_inquiries ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT now();
CREATE INDEX IF NOT EXISTS idx_contact_inquiries_created_at ON public.contact_inquiries(created_at DESC);

-- The storefront can submit enquiries; only administrators/managers can inspect,
-- update, or delete them from the admin workspace.
DROP POLICY IF EXISTS "Admins can manage Priyontor enquiries" ON public.contact_inquiries;
CREATE POLICY "Admins can manage Priyontor enquiries"
  ON public.contact_inquiries FOR ALL
  USING (public.is_admin_or_manager(auth.uid()))
  WITH CHECK (public.is_admin_or_manager(auth.uid()));

-- Admin listing queries are frequent; these indexes keep them responsive.
CREATE INDEX IF NOT EXISTS idx_products_created_at ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(status);
CREATE INDEX IF NOT EXISTS idx_reviews_created_at ON public.reviews(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_coupons_active ON public.coupons(is_active);
CREATE INDEX IF NOT EXISTS idx_banners_position_active ON public.banners(position, is_active);

-- Grant authenticated application users table privileges; RLS remains authoritative.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.admin_audit_logs TO authenticated;
