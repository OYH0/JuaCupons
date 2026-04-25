---
tags: [database, rls, security]
updated: 2026-04-18
---

# RLS e Policies

Todas as tabelas têm RLS ativado. Resumo por tabela.

## Helper functions

### `is_admin_or_master()`
```sql
CREATE FUNCTION public.is_admin_or_master()
RETURNS boolean
LANGUAGE plpgsql SECURITY DEFINER AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid()
    AND tipo_usuario IN ('admin', 'master')
  );
END;
$$;
```
Motivo: evitar **recursão infinita** quando policies de `profiles` consultam `profiles`. Migration `20260408020500`.

## `profiles`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Public profiles are viewable by everyone.` | SELECT | `true` |
| `Users can insert their own profile.` | INSERT | `auth.uid() = id` |
| `Users can update own profile.` | UPDATE | `auth.uid() = id` |
| `Admins can select profiles` | SELECT | `is_admin_or_master()` |
| `Admins can update profiles` | UPDATE | `is_admin_or_master()` |

## `stores`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Stores viewable by everyone.` | SELECT | `true` |
| `Lojistas can insert own store.` | INSERT | `auth.uid() = id_lojista AND exists(profiles.tipo_usuario='lojista')` |
| `Admins can update stores` | UPDATE | `auth.uid() = id_lojista OR admin/master` |

⚠️ A policy antiga `Lojistas can update own store.` foi **removida** pela migration `20260419000000_consolidate_stores_update_policy.sql` — `Admins can update stores` já cobre dono + admin.

## `coupons`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Coupons viewable by everyone.` | SELECT | `true` |
| `Lojistas can insert coupons to their stores` | INSERT | `exists(stores WHERE id=id_loja AND id_lojista=auth.uid())` |
| `Lojistas can update coupons` | UPDATE | idem |
| `Admins can update coupons` | UPDATE | `is_admin_or_master()` |
| `Admins can delete coupons` | DELETE | `is_admin_or_master()` |

## `user_coupons`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Users can view their own coupons` | SELECT | `auth.uid() = id_usuario` |
| `Users can insert their own coupons` | INSERT | `auth.uid() = id_usuario` |
| `Lojistas can select user coupons specific to their stores` | SELECT | join `coupons` + `stores` checando `s.id_lojista = auth.uid()` |
| `Lojistas can update user coupons specific to their stores` | UPDATE | idem |
| `Admins can select user_coupons` | SELECT | `is_admin_or_master()` |

## `store_favorites`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Users can view their own favorites` | SELECT | `auth.uid() = id_usuario` |
| `Users can insert their own favorites` | INSERT | `auth.uid() = id_usuario` |
| `Users can delete their own favorites` | DELETE | `auth.uid() = id_usuario` |

⚠️ **Não há policy de SELECT para admin** — admin-panel não consegue ver favoritos alheios.

## `audit_logs`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Admins can view audit logs` | SELECT | `is_admin_or_master()` |

Não há policies de INSERT porque os triggers são `SECURITY DEFINER`.

## `global_settings`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Anyone can select global_settings` | SELECT | `true` |
| `Admins can insert/update/delete global_settings` | I/U/D | `is_admin_or_master()` |

## `push_broadcasts`

| Policy | Operação | Who |
| ------ | -------- | --- |
| `Anyone can select push_broadcasts` | SELECT | `is_active=true AND (expires_at IS NULL OR expires_at > now())` |
| Admin I/U/D | | `is_admin_or_master()` |

## Storage buckets

| Bucket | Público? | Quem escreve |
| ------ | -------- | ----------- |
| `lojista-documentos` | **público** (forçado em `20260407`) | qualquer lojista autenticado |
| `store-logos` | público | lojista ou master |
| `store-banners` | público | lojista ou master |
| `coupon-banners` | público | lojista ou master |

⚠️ `lojista-documentos` é **público** — isso é intencional (migration `20260407023434`) mas significa que o path do documento vira URL pública. Em produção, revisar.

## Links
- [[Schema Geral]]
- [[Functions e Triggers]]
- [[Storage Buckets]]
- [[Migrations]]
- [[00-HOME]]
