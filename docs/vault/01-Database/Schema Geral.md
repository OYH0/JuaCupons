---
tags: [database, schema, supabase]
updated: 2026-04-18
---

# Schema Geral

## Diagrama ER (lógico)

```
auth.users
   │ 1:1 (trigger handle_new_user)
   ▼
profiles ──────┐
   │ 1:1       │ 1:N
   │ (id_lojista)│ (id_usuario)
   ▼            ▼
stores       store_favorites ──► stores
   │ 1:N
   ▼
coupons
   │ 1:N
   ▼
user_coupons  (id_usuario → profiles)

audit_logs      (user_id → auth.users)
global_settings (standalone)
push_broadcasts (standalone)
```

## Tabelas principais

| Tabela | Chave primária | Papel |
| ------ | -------------- | ----- |
| `profiles` | `id` (FK auth.users) | Dados do usuário + tipo |
| `stores` | `id` | Loja de um lojista (**1:1** com profiles via UNIQUE `id_lojista`) |
| `coupons` | `id` | Cupom criado por uma loja |
| `user_coupons` | `id` | Ingresso QR na carteira do cliente |
| `store_favorites` | composta `(id_usuario, id_loja)` | N:N curtidas |
| `audit_logs` | `id` | Trilha de auditoria (triggers populam) |
| `global_settings` | `key` | Chave/valor JSONB (maintenance_mode etc.) |
| `push_broadcasts` | `id` | Avisos ativos visíveis a todos |

Ver [[Tabelas]] para colunas detalhadas.

## Enums

| Enum | Valores | Onde |
| ---- | ------- | ---- |
| `user_role` | `cliente`, `lojista`, `admin`, `master` | `profiles.tipo_usuario` |
| `user_coupon_status` | `disponivel`, `resgatado`, `expirado` | `user_coupons.status` |
| `store_verification_status` | `pendente`, `em_analise`, `aprovada`, `rejeitada` | `stores.status_verificacao` |

`admin` e `master` adicionados pela migration `20260407000000_add_admin_role.sql`.

## Relações críticas

- `profiles.id` = `auth.users.id` (cascade on delete)
- `stores.id_lojista` → `profiles.id` + **UNIQUE** (constraint `stores_id_lojista_key`, garante 1:1)
- `coupons.id_loja` → `stores.id` (cascade)
- `user_coupons` tem UNIQUE `(id_usuario, id_cupom)` → cliente só pode resgatar cada cupom 1x
- `user_coupons.codigo_qr` é UNIQUE — default `gen_random_uuid()::text`

## Colunas especiais

### `stores`
- `pin_config JSONB` — configuração de cor/ícone do pin customizado no mapa
- `banner_url text` — banner do cabeçalho da página pública
- `logo_url text` — logo em listas/cards
- `status_verificacao` — gate para aparecer no app? (verificar na lógica — atualmente não parece filtrar)
- `cnpj`, `documento_url` — credenciamento

### `coupons`
- `valor_original numeric(10,2)` — preço antes do desconto (para cálculo de "total economizado")
- `desconto_percentual integer`
- `banner_url text` — banner de destaque no home
- `is_premium boolean`
- `quantidade_total`, `quantidade_disponivel` — **nullable, legado**. Trigger de decremento foi removido (migration `20260421`).
- `data_validade timestamptz` — **fonte única de verdade** para cupom ativo

### `profiles`
- `pontos_masters integer default 0` — gamificação (atualmente só exibido no profile cliente, sem lógica de incremento visível)
- `cpf text UNIQUE`

## Próximos passos de leitura
- [[Tabelas]] — detalhes coluna-a-coluna
- [[RLS e Policies]] — quem vê/muda o quê
- [[Functions e Triggers]]
- [[RPCs]]
- [[Storage Buckets]]
- [[Migrations]] — timeline cronológica
