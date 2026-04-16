/**
 * Script para aplicar o fix do trigger handle_new_user diretamente via pg
 * Executa: node scripts/fix_trigger.js
 */
const { Client } = require('pg');

const SQL = `
-- Fix: trigger handle_new_user com SECURITY DEFINER SET row_security = off
-- Isso é necessário porque auth.uid() é NULL durante trigger, bloqueando RLS

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  v_tipo text;
  v_tipo_enum user_role;
BEGIN
  v_tipo := new.raw_user_meta_data->>'tipo_usuario';
  
  BEGIN
    v_tipo_enum := v_tipo::user_role;
  EXCEPTION WHEN OTHERS THEN
    v_tipo_enum := 'cliente';
  END;

  IF v_tipo_enum IS NULL THEN
    v_tipo_enum := 'cliente';
  END IF;

  INSERT INTO public.profiles (id, nome, tipo_usuario)
  VALUES (
    new.id,
    new.raw_user_meta_data->>'nome',
    v_tipo_enum
  )
  ON CONFLICT (id) DO UPDATE
    SET 
      nome = EXCLUDED.nome,
      tipo_usuario = EXCLUDED.tipo_usuario;

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET row_security = off;

-- Recriar o trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE PROCEDURE public.handle_new_user();

-- Adicionar constraint UNIQUE em id_lojista se não existir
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

-- Criar função upsert_own_store se não existir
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
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.upsert_own_store TO authenticated;

SELECT 'Trigger fix aplicado com sucesso!' as resultado;
`;

async function applyFix() {
  const client = new Client({
    host: 'localhost',
    port: 54322,
    database: 'postgres',
    user: 'postgres',
    password: 'postgres',
  });

  try {
    console.log('Conectando ao banco local...');
    await client.connect();
    console.log('Conectado! Aplicando fix...');
    
    const result = await client.query(SQL);
    const lastRow = result[result.length - 1];
    if (lastRow && lastRow.rows && lastRow.rows[0]) {
      console.log('✅', lastRow.rows[0].resultado);
    } else {
      console.log('✅ Fix aplicado com sucesso!');
    }
  } catch (err) {
    console.error('❌ Erro ao aplicar fix:', err.message);
    process.exit(1);
  } finally {
    await client.end();
  }
}

applyFix();
