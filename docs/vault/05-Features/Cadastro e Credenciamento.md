---
tags: [feature, cadastro, lojista, credenciamento]
updated: 2026-04-18
---

# Cadastro e Credenciamento

## Cadastro (signup)

Ver [[02-Telas/Auth e Cadastro]] + [[00-Arquitetura/Fluxo de Autenticação]].

Fluxo em 5 steps (quando lojista) → `supabase.auth.signUp` com metadata → trigger `handle_new_user` (ver [[01-Database/Functions e Triggers]]) cria `profiles` + eventual `stores` (status `pendente`).

## Credenciamento

[app/(lojista)/credenciamento.tsx](../../../app/(lojista)/credenciamento.tsx).

### Estados da loja (`status_verificacao`)

```
pendente → em_analise → aprovada
                     ↘
                      rejeitada
```

### Fluxo do lojista

1. Cadastra conta (vira `pendente`)
2. Abre Credenciamento no app
3. Upload de RG/CNH via `ImagePicker` → `uploadImage({ bucket: 'lojista-documentos', path: '<userId>/doc-<timestamp>' })`
4. Update `stores.documento_url` + `status_verificacao = 'em_analise'`
5. Admin/master revisa no [[06-Admin-Panel/Visão Geral]] → aprova ou rejeita

### Status e trigger de log

Toda mudança em `stores.status_verificacao` dispara `on_store_verification` que escreve em `audit_logs` (ver [[01-Database/Functions e Triggers#Triggers de auditoria]]).

### Policy RLS

Lojista atualiza sua própria loja (parte de `Admins can update stores`). Admin/master também (via `is_admin_or_master()`).

### UI

Cada status tem um **status box colorido**:
- `pendente` — cinza (informativo)
- `em_analise` — amarelo/laranja
- `aprovada` — verde
- `rejeitada` — vermelho

## Links
- [[02-Telas/Auth e Cadastro]]
- [[02-Telas/Lojista#Credenciamento]]
- [[01-Database/Storage Buckets]]
- [[01-Database/Functions e Triggers]]
- [[00-HOME]]
