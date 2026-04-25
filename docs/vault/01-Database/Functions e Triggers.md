---
tags: [database, functions, triggers]
updated: 2026-04-18
---

# Functions e Triggers

## Signup — `handle_new_user()`

**Trigger**: `on_auth_user_created AFTER INSERT ON auth.users`.

**Versão atual** (consolidada em `20260411085400_add_cpf_to_handle_new_user.sql`):

```sql
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET row_security = off
SET search_path = public AS $$
DECLARE v_tipo user_role;
BEGIN
  BEGIN
    v_tipo := (new.raw_user_meta_data->>'tipo_usuario')::user_role;
  EXCEPTION WHEN OTHERS THEN v_tipo := 'cliente';
  END;
  IF v_tipo IS NULL THEN v_tipo := 'cliente'; END IF;

  INSERT INTO profiles (id, nome, cpf, tipo_usuario)
  VALUES (new.id, new.raw_user_meta_data->>'nome',
          new.raw_user_meta_data->>'cpf', v_tipo)
  ON CONFLICT (id) DO UPDATE SET
    nome = EXCLUDED.nome,
    cpf = COALESCE(EXCLUDED.cpf, profiles.cpf),
    tipo_usuario = EXCLUDED.tipo_usuario;

  IF v_tipo = 'lojista' AND (new.raw_user_meta_data->>'loja_nome') IS NOT NULL THEN
    INSERT INTO stores (id_lojista, nome, categoria, endereco, cnpj, status_verificacao)
    VALUES (new.id, ..., 'pendente')
    ON CONFLICT (id_lojista) DO NOTHING;
  END IF;

  RETURN new;
END;
$$;
```

**Por que `SET row_security = off`**: durante o trigger, `auth.uid()` é NULL → RLS bloquearia o INSERT.

## Resgate de cupom — `redeem_user_coupon(p_codigo_qr text)`

RPC **atômica** chamada pelo lojista no scanner. Ver [[RPCs#redeem_user_coupon]] para contrato completo.

```
BEGIN TX
  SELECT ... FOR UPDATE (user_coupons)
  validate: status='disponivel', data_validade > now(), loja é do caller
  UPDATE user_coupons SET status='resgatado', data_resgate=now()
  RETURN (user_coupon_id, coupon_title, customer_name)
COMMIT
```

## Upsert de loja — `upsert_own_store(...)`

Função `SECURITY DEFINER` para contornar race condition quando lojista edita sua loja logo após signup. Ver [[RPCs#upsert_own_store]].

## Métricas admin — `get_admin_metrics()`

RPC que retorna JSON com contagens:
- `total_users`
- `total_stores`
- `active_coupons` (data_validade > now)
- `total_redemptions` (user_coupons.status = 'resgatado')

Rejeita com `RAISE EXCEPTION` se caller não é admin/master.

Migração mais recente: `20260421000000_coupon_valor_original.sql` (recriada sem o filtro `quantidade_disponivel`).

## CPF check — `check_cpf_exists(p_cpf text)`

Helper para o cadastro validar CPF duplicado **antes** do signup. `GRANT EXECUTE TO anon, authenticated` (migration `20260411152500`).

## Trigger legado (removido) — `decrement_coupon_availability`

Decrementava `coupons.quantidade_disponivel` a cada INSERT em `user_coupons`. **Removido em `20260421`** com a decisão de cupons não terem mais estoque. Colunas ficaram nullable.

## Triggers de auditoria

Populados em `SECURITY DEFINER`:

| Trigger | Evento | Ação |
| ------- | ------ | ---- |
| `on_store_verification` | AFTER UPDATE `stores` | Log se `status_verificacao` mudou |
| `on_profile_insert` | AFTER INSERT `profiles` | Log "Novo usuário cadastrado" |
| `on_coupon_delete` | AFTER DELETE `coupons` | Log "Cupom removido pelo admin" |

## Ordem de criação (referência)

1. `20260321022918_init_schema` — `handle_new_user` inicial (tipo fixo cliente)
2. `20260401024220_coupon_triggers` — `decrement_coupon_availability` (removido depois)
3. `20260406000000_fix_trigger_and_store_policy` — `handle_new_user` v2 com tipo_usuario do metadata + `upsert_own_store`
4. `20260408000000_fix_store_creation_on_signup` — `handle_new_user` v3 cria store se lojista
5. `20260408020000_admin_policies_and_metrics` — `get_admin_metrics` v1
6. `20260408020500_fix_admin_rls` — `is_admin_or_master` + policies refatoradas
7. `20260408030000_create_audit_logs` — triggers de log
8. `20260411085400_add_cpf_to_handle_new_user` — v4 com CPF
9. `20260411152500_create_rpc_check_cpf` — `check_cpf_exists`
10. `20260417000000_redeem_user_coupon_rpc` — resgate atômico
11. `20260421000000_coupon_valor_original` — remove decrement trigger, reforma `get_admin_metrics`

Ver [[Migrations]] para linha do tempo completa.

## Links
- [[Schema Geral]]
- [[RLS e Policies]]
- [[RPCs]]
- [[Migrations]]
- [[00-HOME]]
