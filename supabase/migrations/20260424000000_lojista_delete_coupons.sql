-- Permite que o lojista dono da loja apague os próprios cupons.
DROP POLICY IF EXISTS "Lojistas can delete coupons" ON public.coupons;
CREATE POLICY "Lojistas can delete coupons" ON public.coupons FOR DELETE USING (
  EXISTS (
    SELECT 1 FROM public.stores
    WHERE id = coupons.id_loja
      AND id_lojista = auth.uid()
  )
);
