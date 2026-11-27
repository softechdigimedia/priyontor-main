
-- Drop the overly permissive policy
DROP POLICY IF EXISTS "Anyone can view product images" ON public.product_images;

-- Create a more restrictive policy that only shows images for active products
CREATE POLICY "Anyone can view active product images" 
ON public.product_images 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.products 
    WHERE products.id = product_images.product_id 
    AND products.status = 'active'
  )
);
