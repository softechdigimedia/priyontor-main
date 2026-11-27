-- Create transactions table for payment records
CREATE TABLE IF NOT EXISTS public.transactions (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL,
  user_id uuid,
  transaction_type text NOT NULL DEFAULT 'payment',
  payment_method text,
  payment_gateway text,
  gateway_transaction_id text,
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'INR',
  status text NOT NULL DEFAULT 'pending',
  gateway_response jsonb DEFAULT '{}'::jsonb,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;

-- Create policies for transactions (if not exist)
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'transactions' AND policyname = 'Admins can manage all transactions') THEN
    CREATE POLICY "Admins can manage all transactions"
      ON public.transactions FOR ALL
      USING (is_admin_or_manager(auth.uid()));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'transactions' AND policyname = 'Users can view own transactions') THEN
    CREATE POLICY "Users can view own transactions"
      ON public.transactions FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_transactions_order_id ON public.transactions(order_id);
CREATE INDEX IF NOT EXISTS idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_transactions_status ON public.transactions(status);

-- Trigger for updated_at (drop and recreate)
DROP TRIGGER IF EXISTS update_transactions_updated_at ON public.transactions;
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Create delivery_tracking table
CREATE TABLE IF NOT EXISTS public.delivery_tracking (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE NOT NULL,
  provider text NOT NULL,
  tracking_number text,
  awb_number text,
  provider_order_id text,
  status text NOT NULL DEFAULT 'created',
  status_history jsonb DEFAULT '[]'::jsonb,
  estimated_delivery timestamp with time zone,
  actual_delivery timestamp with time zone,
  provider_response jsonb DEFAULT '{}'::jsonb,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.delivery_tracking ENABLE ROW LEVEL SECURITY;

-- Create policies for delivery_tracking
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'delivery_tracking' AND policyname = 'Admins can manage all delivery tracking') THEN
    CREATE POLICY "Admins can manage all delivery tracking"
      ON public.delivery_tracking FOR ALL
      USING (is_admin_or_manager(auth.uid()));
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'delivery_tracking' AND policyname = 'Users can view own delivery tracking') THEN
    CREATE POLICY "Users can view own delivery tracking"
      ON public.delivery_tracking FOR SELECT
      USING (EXISTS (
        SELECT 1 FROM orders WHERE orders.id = delivery_tracking.order_id AND orders.user_id = auth.uid()
      ));
  END IF;
END $$;

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_order_id ON public.delivery_tracking(order_id);
CREATE INDEX IF NOT EXISTS idx_delivery_tracking_tracking_number ON public.delivery_tracking(tracking_number);

-- Trigger for updated_at
DROP TRIGGER IF EXISTS update_delivery_tracking_updated_at ON public.delivery_tracking;
CREATE TRIGGER update_delivery_tracking_updated_at
  BEFORE UPDATE ON public.delivery_tracking
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert demo collections if not exist
INSERT INTO public.collections (name, slug, description, is_active, is_featured, display_order)
SELECT 'Bridal Collection', 'bridal', 'Timeless pieces for your special day', true, true, 1
WHERE NOT EXISTS (SELECT 1 FROM public.collections WHERE slug = 'bridal');

INSERT INTO public.collections (name, slug, description, is_active, is_featured, display_order)
SELECT 'Heritage Collection', 'heritage', 'Traditional designs with modern elegance', true, true, 2
WHERE NOT EXISTS (SELECT 1 FROM public.collections WHERE slug = 'heritage');

INSERT INTO public.collections (name, slug, description, is_active, is_featured, display_order)
SELECT 'Modern Classics', 'modern-classics', 'Contemporary jewelry for everyday luxury', true, true, 3
WHERE NOT EXISTS (SELECT 1 FROM public.collections WHERE slug = 'modern-classics');

INSERT INTO public.collections (name, slug, description, is_active, is_featured, display_order)
SELECT 'Diamond Dreams', 'diamond-dreams', 'Exquisite diamond jewelry collection', true, false, 4
WHERE NOT EXISTS (SELECT 1 FROM public.collections WHERE slug = 'diamond-dreams');

-- Insert demo products if not exist
DO $$
DECLARE
  rings_cat_id uuid;
  necklaces_cat_id uuid;
  earrings_cat_id uuid;
  bracelets_cat_id uuid;
  pendants_cat_id uuid;
  bangles_cat_id uuid;
  bridal_col_id uuid;
  heritage_col_id uuid;
  modern_col_id uuid;
  diamond_col_id uuid;
BEGIN
  -- Get category IDs
  SELECT id INTO rings_cat_id FROM public.categories WHERE slug = 'rings' LIMIT 1;
  SELECT id INTO necklaces_cat_id FROM public.categories WHERE slug = 'necklaces' LIMIT 1;
  SELECT id INTO earrings_cat_id FROM public.categories WHERE slug = 'earrings' LIMIT 1;
  SELECT id INTO bracelets_cat_id FROM public.categories WHERE slug = 'bracelets' LIMIT 1;
  SELECT id INTO pendants_cat_id FROM public.categories WHERE slug = 'pendants' LIMIT 1;
  SELECT id INTO bangles_cat_id FROM public.categories WHERE slug = 'bangles' LIMIT 1;
  
  -- Get collection IDs
  SELECT id INTO bridal_col_id FROM public.collections WHERE slug = 'bridal' LIMIT 1;
  SELECT id INTO heritage_col_id FROM public.collections WHERE slug = 'heritage' LIMIT 1;
  SELECT id INTO modern_col_id FROM public.collections WHERE slug = 'modern-classics' LIMIT 1;
  SELECT id INTO diamond_col_id FROM public.collections WHERE slug = 'diamond-dreams' LIMIT 1;

  -- Insert demo products only if table is empty
  IF NOT EXISTS (SELECT 1 FROM public.products LIMIT 1) THEN
    INSERT INTO public.products (name, slug, description, short_description, sku, base_price, sale_price, category_id, collection_id, material, weight, purity, stone_type, stock_quantity, status, is_featured, is_bestseller, is_new_arrival) VALUES
      ('Eternal Solitaire Diamond Ring', 'eternal-solitaire-ring', 'A stunning solitaire diamond ring crafted in 18K white gold.', 'Classic solitaire diamond ring in 18K white gold', 'RING-001', 185000, 165000, rings_cat_id, bridal_col_id, '18K White Gold', 5.2, '750', 'Diamond', 5, 'active', true, true, true),
      ('Royal Heritage Necklace', 'royal-heritage-necklace', 'An exquisite heritage necklace featuring intricate kundan work.', 'Traditional kundan necklace with emeralds', 'NECK-001', 450000, NULL, necklaces_cat_id, heritage_col_id, '22K Gold', 85.5, '916', 'Uncut Diamond, Emerald', 3, 'active', true, true, false),
      ('Pearl Drop Earrings', 'pearl-drop-earrings', 'Elegant drop earrings featuring lustrous South Sea pearls.', 'South Sea pearl earrings with diamonds', 'EAR-001', 78000, 68000, earrings_cat_id, modern_col_id, '18K Gold', 12.3, '750', 'Pearl, Diamond', 8, 'active', true, false, true),
      ('Diamond Tennis Bracelet', 'diamond-tennis-bracelet', 'A timeless tennis bracelet featuring 5 carats of diamonds.', 'Classic diamond tennis bracelet', 'BRAC-001', 320000, 285000, bracelets_cat_id, diamond_col_id, '18K White Gold', 18.5, '750', 'Diamond', 4, 'active', true, true, false),
      ('Lotus Diamond Pendant', 'lotus-diamond-pendant', 'A delicate lotus-inspired pendant with diamond cluster.', 'Rose gold lotus pendant with diamonds', 'PEND-001', 45000, NULL, pendants_cat_id, modern_col_id, '18K Rose Gold', 4.8, '750', 'Diamond', 12, 'active', false, false, true),
      ('Traditional Gold Bangles Set', 'traditional-gold-bangles', 'Handcrafted 22K gold bangles with meenakari work.', 'Handcrafted 22K gold bangles pair', 'BANG-001', 225000, 199000, bangles_cat_id, heritage_col_id, '22K Gold', 62.0, '916', NULL, 6, 'active', true, false, false),
      ('Cluster Diamond Ring', 'cluster-diamond-ring', 'Stunning cluster ring with floral diamond pattern.', 'Floral cluster diamond ring', 'RING-002', 125000, NULL, rings_cat_id, modern_col_id, '18K Yellow Gold', 6.1, '750', 'Diamond', 7, 'active', false, true, false),
      ('Vintage Pearl Necklace', 'vintage-pearl-necklace', 'AAA-grade Akoya pearl strand with diamond clasp.', 'AAA Akoya pearl strand necklace', 'NECK-002', 165000, 145000, necklaces_cat_id, heritage_col_id, '18K Gold, Pearls', 48.2, '750', 'Pearl, Diamond', 4, 'active', false, false, true);
  END IF;
END $$;