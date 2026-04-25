-- Consolida as policies de UPDATE em public.stores.
-- A antiga "Lojistas can update own store." (do init_schema) é redundante:
-- a policy "Admins can update stores" já cobre auth.uid() = id_lojista
-- e também admin/master. Mantemos só a consolidada para reduzir confusão.

DROP POLICY IF EXISTS "Lojistas can update own store." ON public.stores;

-- Garante que a policy consolidada existe (idempotente).
DROP POLICY IF EXISTS "Admins can update stores" ON public.stores;
CREATE POLICY "Admins can update stores" ON public.stores
  FOR UPDATE
  USING (
    auth.uid() = id_lojista
    OR EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.tipo_usuario IN ('admin', 'master')
    )
  );
