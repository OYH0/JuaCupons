-- Permite aos admins ver e gerenciar a tabela profiles
CREATE POLICY "Admins can select profiles" ON public.profiles FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.tipo_usuario IN ('admin', 'master'))
);

CREATE POLICY "Admins can update profiles" ON public.profiles FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.tipo_usuario IN ('admin', 'master'))
);

-- Permite aos admins gerenciar cupons integralmente (caso precioso pra dashboard ou apagar)
CREATE POLICY "Admins can update coupons" ON public.coupons FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.tipo_usuario IN ('admin', 'master'))
);

CREATE POLICY "Admins can delete coupons" ON public.coupons FOR DELETE USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.tipo_usuario IN ('admin', 'master'))
);

-- Permite aos admins ver a carteira geral (transações/resgates) para cálculo do dashboard
CREATE POLICY "Admins can select user_coupons" ON public.user_coupons FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = auth.uid() AND p.tipo_usuario IN ('admin', 'master'))
);

-- View/RPC Metrics para o front end chamar
CREATE OR REPLACE FUNCTION get_admin_metrics()
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    total_users INT;
    total_stores INT;
    active_coupons INT;
    total_redemptions INT;
    metrics json;
BEGIN
    -- Verifica se o auth uid é de fato um admin ou master antes de devolver info pesada
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND tipo_usuario IN ('admin', 'master')) THEN
        RAISE EXCEPTION 'Acesso Negado: Usuário não é administrador.';
    END IF;

    SELECT count(*) INTO total_users FROM public.profiles;
    SELECT count(*) INTO total_stores FROM public.stores;
    -- assume coupon ativo onde data_validade > now e quantidade_disponivel > 0
    SELECT count(*) INTO active_coupons FROM public.coupons WHERE data_validade > now() AND quantidade_disponivel > 0;
    SELECT count(*) INTO total_redemptions FROM public.user_coupons WHERE status = 'resgatado';

    metrics := json_build_object(
        'total_users', total_users,
        'total_stores', total_stores,
        'active_coupons', active_coupons,
        'total_redemptions', total_redemptions
    );

    RETURN metrics;
END;
$$;
