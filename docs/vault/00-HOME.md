---
tags: [moc, home, index]
updated: 2026-04-18
---

# JuaCupons — Segundo Cérebro

App de **cupons de desconto** para a região de Juazeiro do Norte/CE. Três atores:

- **Cliente** (`cliente`): descobre lojas, resgata cupons, guarda na carteira
- **Lojista** (`lojista`): cadastra loja, cria cupons, escaneia QR para validar resgate
- **Admin/Master** (`admin`, `master`): painel web para moderar lojas, cupons e usuários

## Stack

- **Mobile**: Expo 54 + React Native 0.81 + Expo Router 6 + NativeWind 4 + Reanimated 4 (New Architecture ligado)
- **Backend**: Supabase (Postgres + Auth + Storage + RLS + RPC)
- **Admin Panel**: React + Vite (pasta [admin-panel/](../../admin-panel/))
- **Maps**: react-native-maps (Google Maps no Android)
- **Tema principal**: teal `#0d9488` / `#14b8a6`

## Mapa de conteúdo

### 🏗 Arquitetura
- [[00-Arquitetura/Visão Geral]]
- [[00-Arquitetura/Estrutura de Pastas]]
- [[00-Arquitetura/Roteamento e Navegação]]
- [[00-Arquitetura/Fluxo de Autenticação]]

### 🗄 Banco de Dados (Supabase)
- [[01-Database/Schema Geral]] — visão ER + enums
- [[01-Database/Tabelas]] — detalhes por tabela
- [[01-Database/RLS e Policies]]
- [[01-Database/Functions e Triggers]]
- [[01-Database/RPCs]]
- [[01-Database/Storage Buckets]]
- [[01-Database/Migrations]] — histórico cronológico

### 📱 Telas
- [[02-Telas/Cliente - Tabs]]
- [[02-Telas/Lojista]]
- [[02-Telas/Auth e Cadastro]]
- [[02-Telas/Loja Pública]]

### 🧩 Componentes
- [[03-Componentes/AnimatedHeaderLayout]]
- [[03-Componentes/ProfileHero]]
- [[03-Componentes/StoreListCard]]
- [[03-Componentes/CouponCard]]

### 🪝 Hooks & Lib
- [[04-Hooks-Lib/use-profile]]
- [[04-Hooks-Lib/use-lojista-store]]
- [[04-Hooks-Lib/use-categories]]
- [[04-Hooks-Lib/lib-supabase]]
- [[04-Hooks-Lib/lib-redeemCoupon]]
- [[04-Hooks-Lib/lib-imageUpload]]
- [[04-Hooks-Lib/lib-formatters]]
- [[04-Hooks-Lib/lib-couponCounts]]
- [[04-Hooks-Lib/categoryMeta]]

### ✨ Features (visão funcional)
- [[05-Features/Cadastro e Credenciamento]]
- [[05-Features/Resgate de Cupom]]
- [[05-Features/Carteira e QR]]
- [[05-Features/Favoritos]]
- [[05-Features/Total Economizado]]
- [[05-Features/Notificações]]

### 🖥 Admin Panel
- [[06-Admin-Panel/Visão Geral]]

### 📐 Convenções
- [[07-Convenções/Design System]]
- [[07-Convenções/Padrões de Código]]
- [[07-Convenções/Preferências do Usuário]]

## Atalhos rápidos

- Cliente Supabase: [lib/supabase.ts](../../lib/supabase.ts)
- Layout raiz: [app/_layout.tsx](../../app/_layout.tsx)
- Schema inicial: [20260321022918_init_schema.sql](../../supabase/migrations/20260321022918_init_schema.sql)
- Tabs cliente: [app/(tabs)/_layout.tsx](../../app/(tabs)/_layout.tsx)
- Tabs lojista: [app/(lojista)/_layout.tsx](../../app/(lojista)/_layout.tsx)

## Convenção de escrita deste vault

- Links wiki entre notas usam `[[pasta/Nome]]`.
- Links para arquivos de código usam markdown relativo (clicáveis na IDE).
- Cada nota tem frontmatter com `tags` e `updated`.
- Preferir tabelas e listas a parágrafos longos.
- Documentar **decisão + motivo** quando houver trade-off.
