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
