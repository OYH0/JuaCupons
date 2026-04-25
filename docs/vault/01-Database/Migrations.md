---
tags: [database, migrations]
updated: 2026-04-18
---

# Migrations — Timeline Cronológica

Pasta: [supabase/migrations/](../../../supabase/migrations/)

Cada item abaixo descreve: **o que mudou + por quê**.

## 2026-03-21 — [20260321022918_init_schema.sql](../../../supabase/migrations/20260321022918_init_schema.sql)
Schema inicial:
- Enums `user_role` (cliente, lojista), `user_coupon_status`
- Tabelas `profiles`, `stores`, `coupons`, `user_coupons`
- RLS + policies básicas
- Trigger `handle_new_user` v1 (sempre cliente)

## 2026-04-01 — [20260401024220_coupon_triggers.sql](../../../supabase/migrations/20260401024220_coupon_triggers.sql)
`decrement_coupon_availability` trigger em `user_coupons` BEFORE INSERT.
Obs: removido em 2026-04-21.

## 2026-04-02 — [20260402232033_add_cpf_to_profiles.sql](../../../supabase/migrations/20260402232033_add_cpf_to_profiles.sql)
`ALTER TABLE profiles ADD COLUMN cpf text UNIQUE`.

## 2026-04-04 — [20260404000000_add_store_verifications.sql](../../../supabase/migrations/20260404000000_add_store_verifications.sql)
- Enum `store_verification_status` + colunas em `stores` (`cnpj`, `documento_url`, `status_verificacao`)
- Bucket privado `lojista-documentos`
- Policy `Admins can update stores` (primeiro draft)

## 2026-04-06 — [20260406000000_fix_trigger_and_store_policy.sql](../../../supabase/migrations/20260406000000_fix_trigger_and_store_policy.sql)
- `handle_new_user` v2 — lê `tipo_usuario` do metadata + `SECURITY DEFINER SET row_security = off`
- `upsert_own_store` RPC
- UNIQUE `stores_id_lojista_key`

## 2026-04-07 — vários
- `20260407000000_add_admin_role.sql` — enum `user_role` ganha `admin`, `master`
- `20260407023434_make_bucket_public.sql` — `lojista-documentos` vira público
- `20260407024609_fix_admin_update_policy.sql` — policy de UPDATE em stores aceita admin

## 2026-04-08 — diversas
- [20260408000000_fix_store_creation_on_signup.sql](../../../supabase/migrations/20260408000000_fix_store_creation_on_signup.sql) — `handle_new_user` v3: cria store se `loja_nome` no metadata
- [20260408010000_unique_user_coupons.sql](../../../supabase/migrations/20260408010000_unique_user_coupons.sql) — UNIQUE `(id_usuario, id_cupom)` + dedup pré-existente
- [20260408020000_admin_policies_and_metrics.sql](../../../supabase/migrations/20260408020000_admin_policies_and_metrics.sql) — policies admin em profiles/coupons/user_coupons + `get_admin_metrics` v1
- [20260408020500_fix_admin_rls.sql](../../../supabase/migrations/20260408020500_fix_admin_rls.sql) — **importante**: cria `is_admin_or_master()` para evitar recursão RLS
- [20260408030000_create_audit_logs.sql](../../../supabase/migrations/20260408030000_create_audit_logs.sql) — tabela + triggers
- [20260408040000_create_settings_architecture.sql](../../../supabase/migrations/20260408040000_create_settings_architecture.sql) — `global_settings` (maintenance_mode, categories, version) + `push_broadcasts`
- [20260408041000_create_store_favorites.sql](../../../supabase/migrations/20260408041000_create_store_favorites.sql) — tabela de favoritos

## 2026-04-11
- [20260411085400_add_cpf_to_handle_new_user.sql](../../../supabase/migrations/20260411085400_add_cpf_to_handle_new_user.sql) — `handle_new_user` v4 com CPF
- [20260411152500_create_rpc_check_cpf.sql](../../../supabase/migrations/20260411152500_create_rpc_check_cpf.sql) — `check_cpf_exists`
- [20260411155000_create_store_logos_bucket.sql](../../../supabase/migrations/20260411155000_create_store_logos_bucket.sql) — bucket `store-logos`

## 2026-04-17
- [20260417000000_redeem_user_coupon_rpc.sql](../../../supabase/migrations/20260417000000_redeem_user_coupon_rpc.sql) — RPC atômica `redeem_user_coupon`

## 2026-04-18 — [20260418000000_store_banner_and_pin.sql](../../../supabase/migrations/20260418000000_store_banner_and_pin.sql)
- `stores.banner_url`, `stores.pin_config jsonb`
- Bucket `store-banners`

## 2026-04-19 — [20260419000000_consolidate_stores_update_policy.sql](../../../supabase/migrations/20260419000000_consolidate_stores_update_policy.sql)
Remove policy antiga `Lojistas can update own store.` — consolidada com `Admins can update stores` (que já cobre dono).

## 2026-04-20 — [20260420000000_coupon_banner.sql](../../../supabase/migrations/20260420000000_coupon_banner.sql)
- `coupons.banner_url`
- Bucket `coupon-banners`

## 2026-04-21 — [20260421000000_coupon_valor_original.sql](../../../supabase/migrations/20260421000000_coupon_valor_original.sql)
**Decisão importante**:
- `coupons.valor_original numeric(10,2)` — para cálculo de "total economizado"
- Remove trigger `decrement_coupon_availability` + função
- `quantidade_total/disponivel` ficam nullable (legado)
- Recria `get_admin_metrics` sem filtro de quantidade

## Links
- [[Schema Geral]]
- [[Functions e Triggers]]
- [[RLS e Policies]]
- [[RPCs]]
- [[Storage Buckets]]
- [[00-HOME]]
