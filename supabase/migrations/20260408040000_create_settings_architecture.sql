-- 1. Criação da Tabela de Configurações Globais (Chave-Valor)
CREATE TABLE public.global_settings (
    key TEXT PRIMARY KEY,
    value JSONB NOT NULL,
    description TEXT,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS
ALTER TABLE public.global_settings ENABLE ROW LEVEL SECURITY;

-- Políticas de global_settings
-- Qualquer um pode ler as configurações (o app mobile precisa ler o app_maintenance_mode, por ex)
CREATE POLICY "Anyone can select global_settings" ON public.global_settings FOR SELECT USING (true);

-- Apenas master/admin podem modificar
CREATE POLICY "Admins can insert global_settings" ON public.global_settings FOR INSERT WITH CHECK (public.is_admin_or_master());
CREATE POLICY "Admins can update global_settings" ON public.global_settings FOR UPDATE USING (public.is_admin_or_master());
CREATE POLICY "Admins can delete global_settings" ON public.global_settings FOR DELETE USING (public.is_admin_or_master());


-- 2. Criação da Tabela de Avisos (Broadcasts)
CREATE TABLE public.push_broadcasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    type TEXT DEFAULT 'info',
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS
ALTER TABLE public.push_broadcasts ENABLE ROW LEVEL SECURITY;

-- Políticas de push_broadcasts
-- O App publico tem que conseguir ler os broadcasts ativos
CREATE POLICY "Anyone can select push_broadcasts" ON public.push_broadcasts FOR SELECT USING (
    is_active = true AND (expires_at IS NULL OR expires_at > now())
);

-- Apenas admins criam avisos globais
CREATE POLICY "Admins can insert push_broadcasts" ON public.push_broadcasts FOR INSERT WITH CHECK (public.is_admin_or_master());
CREATE POLICY "Admins can update push_broadcasts" ON public.push_broadcasts FOR UPDATE USING (public.is_admin_or_master());
CREATE POLICY "Admins can delete push_broadcasts" ON public.push_broadcasts FOR DELETE USING (public.is_admin_or_master());

-- 3. Inserir chaves fundamentais padrão no sistema
INSERT INTO public.global_settings (key, value, description)
VALUES 
    ('maintenance_mode', 'false'::jsonb, 'Ativa temporariamente uma tela de manutenção e bloqueia acessos ao App principal.'),
    ('store_categories', '["Alimentação", "Vestuário", "Beleza e Saúde", "Serviços", "Entretenimento", "Mercados"]'::jsonb, 'Categorias oficiais pré-cadastradas para as empresas.'),
    ('app_version', '"1.0.0"'::jsonb, 'Versão mínima requerida do app para forçar atualização nas lojas.')
ON CONFLICT (key) DO NOTHING;
