-- Create Storage Bucket for Logos
INSERT INTO storage.buckets (id, name, public) 
VALUES ('store-logos', 'store-logos', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- Drop policies if they exist
DROP POLICY IF EXISTS "Anyone can view logos" ON storage.objects;
CREATE POLICY "Anyone can view logos" ON storage.objects 
  FOR SELECT TO public 
  USING (bucket_id = 'store-logos');

DROP POLICY IF EXISTS "Lojistas can upload logos" ON storage.objects;
CREATE POLICY "Lojistas can upload logos" ON storage.objects 
  FOR INSERT TO authenticated 
  WITH CHECK (
    bucket_id = 'store-logos' AND 
    (auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'lojista') OR auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'master'))
  );

DROP POLICY IF EXISTS "Lojistas can update logos" ON storage.objects;
CREATE POLICY "Lojistas can update logos" ON storage.objects 
  FOR UPDATE TO authenticated 
  USING (
    bucket_id = 'store-logos' AND 
    (auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'lojista') OR auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'master'))
  );
