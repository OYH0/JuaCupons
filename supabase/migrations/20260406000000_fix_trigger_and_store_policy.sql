-- ============================================================
-- Correção: Trigger handle_new_user + Policies da tabela stores
-- ============================================================

-- 1. Atualizar o trigger para propagar tipo_usuario do metadata
-- IMPORTANTE: SET row_security = off é necessário porque durante o trigger
-- auth.uid() é NULL e as RLS policies bloqueiam o INSERT no profiles.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_tipo user_role;
BEGIN
  -- Lê tipo_usuario do metadata. Se não for 'lojista', usa 'cliente' como padrão.
  BEGIN
    v_tipo := (new.raw_user_meta_data->>'tipo_usuario')::user_role;
  EXCEPTION WHEN OTHERS THEN
    v_tipo := 'cliente';
  END;

  IF v_tipo IS NULL THEN
    v_tipo := 'cliente';
  END IF;

  INSERT INTO public.profiles (id, nome, tipo_usuario)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'nome',
    v_tipo
  )
  ON CONFLICT (id) DO UPDATE
    SET 
      nome = EXCLUDED.nome,
      tipo_usuario = EXCLUDED.tipo_usuario;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET row_security = off SET search_path = public;

-- 2. Garantir que o trigger existe e está associado
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- 3. Função auxiliar para inserção de store via SECURITY DEFINER
-- (Contorna a race condition de RLS durante o cadastro)
CREATE OR REPLACE FUNCTION public.upsert_own_store(
  p_nome text,
  p_categoria text DEFAULT NULL,
  p_endereco text DEFAULT NULL,
  p_cnpj text DEFAULT NULL
)
RETURNS uuid AS $$
DECLARE
  v_user_id uuid;
  v_store_id uuid;
BEGIN
  v_user_id := auth.uid();
  
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuário não autenticado';
  END IF;

  -- Upsert: cria ou atualiza a store do lojista
  INSERT INTO public.stores (id_lojista, nome, categoria, endereco, cnpj, status_verificacao)
  VALUES (v_user_id, p_nome, p_categoria, p_endereco, p_cnpj, 'pendente')
  ON CONFLICT (id_lojista) DO UPDATE
    SET
      nome = EXCLUDED.nome,
      categoria = COALESCE(EXCLUDED.categoria, stores.categoria),
      endereco = COALESCE(EXCLUDED.endereco, stores.endereco),
      cnpj = COALESCE(EXCLUDED.cnpj, stores.cnpj)
  RETURNING id INTO v_store_id;

  RETURN v_store_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

GRANT EXECUTE ON FUNCTION public.upsert_own_store TO authenticated;

-- 4. Adicionar constraint UNIQUE em id_lojista (se não existir) para o ON CONFLICT funcionar
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'stores_id_lojista_key' AND conrelid = 'public.stores'::regclass
  ) THEN
    ALTER TABLE public.stores ADD CONSTRAINT stores_id_lojista_key UNIQUE (id_lojista);
  END IF;
END
$$;
