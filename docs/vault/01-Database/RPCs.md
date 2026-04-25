---
tags: [database, rpc]
updated: 2026-04-18
---

# RPCs (Remote Procedure Calls)

RPCs são funções PL/pgSQL chamadas via `supabase.rpc(name, args)`.

## `redeem_user_coupon(p_codigo_qr text)` → table

**Caller**: lojista no scanner.

**Contrato**:
- Input: `codigo_qr` do QR escaneado
- Output: `(user_coupon_id uuid, coupon_title text, customer_name text)` em sucesso
- Exceptions:
  - `not_authenticated` — caller sem sessão
  - `coupon_not_found` — QR não existe ou cupom excluído
  - `coupon_already_used` — status ≠ `disponivel`
  - `coupon_expired` — `data_validade < now()` (também marca status='expirado')
  - `not_owner` — caller não é `id_lojista` da loja do cupom

**Garantias**:
- `SELECT ... FOR UPDATE` → bloqueia linha durante a transação (sem race)
- `SECURITY DEFINER SET search_path = public`
- `REVOKE ALL FROM public, anon; GRANT EXECUTE TO authenticated`

**Uso em código**: [app/(lojista)/scanner.tsx](../../../app/(lojista)/scanner.tsx) com cooldown de 30s + max 3 tentativas por sessão.

## `upsert_own_store(p_nome, p_categoria, p_endereco, p_cnpj)` → uuid

**Caller**: lojista editando/criando loja.

Retorna `stores.id` da loja criada/atualizada. Usa `ON CONFLICT (id_lojista) DO UPDATE` com `COALESCE` para manter campos antigos caso venham null.

`SECURITY DEFINER` contorna RLS em caso de race.

## `get_admin_metrics()` → json

**Caller**: admin-panel.

Retorna:
```json
{
  "total_users": 120,
  "total_stores": 45,
  "active_coupons": 30,
  "total_redemptions": 75
}
```

Rejeita com `RAISE EXCEPTION 'Acesso Negado: Usuário não é administrador.'` se caller não é admin/master.

## `check_cpf_exists(p_cpf text)` → boolean

**Caller**: cadastro (antes de `auth.signUp`).

`GRANT EXECUTE TO anon, authenticated` — pode ser chamado sem login.

## `is_admin_or_master()` → boolean

Helper interno usado por policies RLS. `SECURITY DEFINER`. Ver [[RLS e Policies#Helper functions]].

## Links
- [[Functions e Triggers]]
- [[RLS e Policies]]
- [[05-Features/Resgate de Cupom]]
- [[00-HOME]]
