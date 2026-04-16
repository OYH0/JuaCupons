-- Update handle_new_user to include cpf insertion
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

  INSERT INTO public.profiles (id, nome, cpf, tipo_usuario)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'nome',
    new.raw_user_meta_data->>'cpf',
    v_tipo
  )
  ON CONFLICT (id) DO UPDATE
    SET 
      nome = EXCLUDED.nome,
      cpf = COALESCE(EXCLUDED.cpf, public.profiles.cpf),
      tipo_usuario = EXCLUDED.tipo_usuario;

  -- Se for lojista, garantir inserção da store imediatamente apenas se nome da loja estiver no metadata
  IF v_tipo = 'lojista' AND (new.raw_user_meta_data->>'loja_nome') IS NOT NULL THEN
    INSERT INTO public.stores (id_lojista, nome, categoria, endereco, cnpj, status_verificacao)
    VALUES (
      new.id,
      new.raw_user_meta_data->>'loja_nome',
      new.raw_user_meta_data->>'loja_categoria',
      new.raw_user_meta_data->>'loja_endereco',
      new.raw_user_meta_data->>'loja_cnpj',
      'pendente'
    )
    ON CONFLICT (id_lojista) DO NOTHING;
  END IF;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET row_security = off SET search_path = public;
