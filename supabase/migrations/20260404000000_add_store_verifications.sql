-- Create verification status enum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'store_verification_status') THEN
    EXECUTE 'CREATE TYPE store_verification_status AS ENUM (''pendente'', ''em_analise'', ''aprovada'', ''rejeitada'')';
  END IF;
END
$$;

-- Modify stores table to add verification columns
ALTER TABLE public.stores 
    ADD COLUMN IF NOT EXISTS status_verificacao store_verification_status NOT NULL DEFAULT 'pendente',
    ADD COLUMN IF NOT EXISTS cnpj text,
    ADD COLUMN IF NOT EXISTS documento_url text;

-- Create Storage Bucket for Documents
INSERT INTO storage.buckets (id, name, public) 
VALUES ('lojista-documentos', 'lojista-documentos', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies (idempotent: drop before create)
DROP POLICY IF EXISTS "Lojistas insert documents" ON storage.objects;
CREATE POLICY "Lojistas insert documents" ON storage.objects 
  FOR INSERT TO authenticated 
  WITH CHECK (
    bucket_id = 'lojista-documentos' AND 
    auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'lojista')
  );

DROP POLICY IF EXISTS "Admins view all documents" ON storage.objects;
CREATE POLICY "Admins view all documents" ON storage.objects 
  FOR SELECT TO authenticated 
  USING (
    bucket_id = 'lojista-documentos'
  );

-- Store policy for lojistas to access their own documents
DROP POLICY IF EXISTS "Admins can update stores" ON public.stores;
CREATE POLICY "Admins can update stores" ON public.stores 
  FOR UPDATE 
  USING (auth.uid() = id_lojista);
