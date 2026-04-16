-- Criação da tabela de trilha de auditoria (audit_logs)
CREATE TABLE public.audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    action_type TEXT NOT NULL,
    message TEXT NOT NULL,
    user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL, -- ID do usuário ou admin que acionou, se existir
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Ativar RLS
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Permite que admins visualizem os logs (Dashboard)
CREATE POLICY "Admins can view audit logs" ON public.audit_logs FOR SELECT USING (
    public.is_admin_or_master()
);

-- Triggers para automatizar logs
-- 1. Ao verificar/rejeitar conta
CREATE OR REPLACE FUNCTION log_store_verification()
RETURNS TRIGGER AS $$
BEGIN
    -- Se o status de verificação da loja for alterado
    IF NEW.status_verificacao IS DISTINCT FROM OLD.status_verificacao THEN
        INSERT INTO public.audit_logs (action_type, message, user_id)
        VALUES ('store_status', 'Loja ' || COALESCE(NEW.nome, 'Sem Nome') || ' teve status alterado para ' || NEW.status_verificacao, auth.uid());
    END IF;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_store_verification
AFTER UPDATE ON public.stores
FOR EACH ROW EXECUTE FUNCTION log_store_verification();

-- 2. Novo cadastro na plataforma
CREATE OR REPLACE FUNCTION log_new_profile()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (action_type, message, user_id)
    VALUES ('new_user', 'Novo usuário (' || NEW.tipo_usuario || ') cadastrado: ' || COALESCE(NEW.nome, NEW.id::text), auth.uid());
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_profile_insert
AFTER INSERT ON public.profiles
FOR EACH ROW EXECUTE FUNCTION log_new_profile();

-- 3. Quando admin deleta ou modifica cupom (Apenas o log de DELETE como gatilho)
CREATE OR REPLACE FUNCTION log_coupon_deletion()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.audit_logs (action_type, message, user_id)
    VALUES ('coupon_deleted', 'Cupom "' || OLD.titulo || '" foi removido pelo administrador.', auth.uid());
    RETURN OLD;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_coupon_delete
AFTER DELETE ON public.coupons
FOR EACH ROW EXECUTE FUNCTION log_coupon_deletion();
