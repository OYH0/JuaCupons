CREATE OR REPLACE FUNCTION public.check_cpf_exists(p_cpf text)
RETURNS boolean AS $$
BEGIN
  RETURN EXISTS(SELECT 1 FROM public.profiles WHERE cpf = p_cpf);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.check_cpf_exists TO anon, authenticated;
