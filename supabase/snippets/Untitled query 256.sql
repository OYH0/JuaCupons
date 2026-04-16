CREATE TYPE store_verification_status AS ENUM ('pendente', 'em_analise', 'aprovada', 'rejeitada');

ALTER TABLE public.stores 
    ADD COLUMN IF NOT EXISTS status_verificacao store_verification_status NOT NULL DEFAULT 'pendente',
    ADD COLUMN IF NOT EXISTS cnpj text,
    ADD COLUMN IF NOT EXISTS documento_url text;

INSERT INTO storage.buckets (id, name, public) 
VALUES ('lojista-documentos', 'lojista-documentos', false)
ON CONFLICT (id) DO NOTHING;
