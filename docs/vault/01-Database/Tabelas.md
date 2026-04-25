---
tags: [database, tabelas]
updated: 2026-04-18
---

# Tabelas — Detalhes

## `profiles`

| Coluna | Tipo | Default | Notas |
| ------ | ---- | ------- | ----- |
| `id` | uuid PK | — | FK `auth.users` (cascade) |
| `nome` | text | null | Lido de `raw_user_meta_data->>'nome'` no trigger |
| `tipo_usuario` | `user_role` | `'cliente'` | Pode ser admin/master (via SQL direto) |
| `pontos_masters` | integer | 0 | Exibido no profile cliente |
| `cpf` | text UNIQUE | null | Adicionado em `20260402`, trigger incluído em `20260411085400` |

RLS: ver [[RLS e Policies#profiles]].

## `stores`

| Coluna | Tipo | Notas |
| ------ | ---- | ----- |
| `id` | uuid PK | default `gen_random_uuid()` |
| `id_lojista` | uuid | FK profiles, **UNIQUE** (1 loja por lojista) |
| `nome` | text NOT NULL | |
| `categoria` | text | usa [[04-Hooks-Lib/categoryMeta]] para UI |
| `endereco` | text | |
| `latitude` | double precision | |
| `longitude` | double precision | |
| `logo_url` | text | bucket `store-logos` |
| `banner_url` | text | bucket `store-banners` (migration `20260418`) |
| `pin_config` | jsonb | `{ color, icon }` (migration `20260418`) |
| `cnpj` | text | |
| `documento_url` | text | bucket `lojista-documentos` |
| `status_verificacao` | `store_verification_status` | default `pendente` |

## `coupons`

| Coluna | Tipo | Notas |
| ------ | ---- | ----- |
| `id` | uuid PK | |
| `id_loja` | uuid FK stores cascade | |
| `titulo` | text NOT NULL | |
| `descricao_regras` | text | |
| `desconto_percentual` | integer NOT NULL | |
| `quantidade_total` | integer NULLABLE | **legado**, sem lógica ativa |
| `quantidade_disponivel` | integer NULLABLE | **legado**, trigger de decremento removido em `20260421` |
| `data_validade` | timestamptz NOT NULL | **fonte única** de cupom ativo |
| `is_premium` | boolean default false | |
| `banner_url` | text | bucket `coupon-banners` (migration `20260420`) |
| `valor_original` | numeric(10,2) | migration `20260421` — base do cálculo "total economizado" |

**Query típica de cupom ativo**:
```ts
.from('coupons').gt('data_validade', new Date().toISOString())
```

## `user_coupons` (carteira)

| Coluna | Tipo | Notas |
| ------ | ---- | ----- |
| `id` | uuid PK | |
| `id_usuario` | uuid FK profiles cascade | |
| `id_cupom` | uuid FK coupons cascade | |
| `codigo_qr` | text UNIQUE | default `gen_random_uuid()::text` |
| `status` | `user_coupon_status` | default `disponivel` |
| `data_resgate` | timestamptz | populada pela RPC `redeem_user_coupon` |

**UNIQUE `(id_usuario, id_cupom)`** — migration `20260408010000`. Deduplica com `ROW_NUMBER() OVER` antes de criar.

## `store_favorites`

| Coluna | Tipo | Notas |
| ------ | ---- | ----- |
| `id_usuario` | uuid FK profiles cascade | **parte da PK composta** |
| `id_loja` | uuid FK stores cascade | **parte da PK composta** |
| `created_at` | timestamptz default now() | |

## `audit_logs`

| Coluna | Tipo | Populado por |
| ------ | ---- | ----------- |
| `id` | uuid PK | |
| `action_type` | text | `store_status`, `new_user`, `coupon_deleted` |
| `message` | text | string humanizada |
| `user_id` | uuid FK auth.users SET NULL | `auth.uid()` no trigger |
| `created_at` | timestamptz default now() | |

Triggers que populam: ver [[Functions e Triggers#Audit]].

## `global_settings`

| Coluna | Tipo |
| ------ | ---- |
| `key` | text PK |
| `value` | jsonb NOT NULL |
| `description` | text |
| `updated_at` | timestamptz default now() |

**Chaves padrão inseridas** pela migration `20260408040000`:
- `maintenance_mode` → `false`
- `store_categories` → `["Alimentação", "Vestuário", ...]`
- `app_version` → `"1.0.0"`

RLS: qualquer um lê; só admin/master escreve.

## `push_broadcasts`

| Coluna | Tipo |
| ------ | ---- |
| `id` | uuid PK |
| `title` | text NOT NULL |
| `message` | text NOT NULL |
| `type` | text default `'info'` |
| `is_active` | boolean default true |
| `expires_at` | timestamptz |
| `created_at` | timestamptz default now() |

RLS SELECT: filtra `is_active=true AND (expires_at IS NULL OR expires_at > now())`.

## Links
- [[Schema Geral]]
- [[RLS e Policies]]
- [[Functions e Triggers]]
- [[Migrations]]
- [[00-HOME]]
