-- Função para verificar se é admin/master evitando recursão infinita no RLS das profiles
CREATE OR REPLACE FUNCTION public.is_admin_or_master()
RETURNS boolean AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND tipo_usuario IN ('admin', 'master')
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Ajusta as políticas de profiles
DROP POLICY IF EXISTS "Admins can select profiles" ON public.profiles;
CREATE POLICY "Admins can select profiles" ON public.profiles FOR SELECT USING (
    public.is_admin_or_master()
);

DROP POLICY IF EXISTS "Admins can update profiles" ON public.profiles;
CREATE POLICY "Admins can update profiles" ON public.profiles FOR UPDATE USING (
    public.is_admin_or_master()
);

-- Ajusta as políticas de coupons
DROP POLICY IF EXISTS "Admins can update coupons" ON public.coupons;
CREATE POLICY "Admins can update coupons" ON public.coupons FOR UPDATE USING (
    public.is_admin_or_master()
);

DROP POLICY IF EXISTS "Admins can delete coupons" ON public.coupons;
CREATE POLICY "Admins can delete coupons" ON public.coupons FOR DELETE USING (
    public.is_admin_or_master()
);

-- Ajusta as políticas de user_coupons
DROP POLICY IF EXISTS "Admins can select user_coupons" ON public.user_coupons;
CREATE POLICY "Admins can select user_coupons" ON public.user_coupons FOR SELECT USING (
    public.is_admin_or_master()
);
