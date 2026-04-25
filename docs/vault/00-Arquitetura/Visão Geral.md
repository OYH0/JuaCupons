---
tags: [arquitetura, overview]
updated: 2026-04-18
---

# Arquitetura — Visão Geral

## Diagrama lógico

```
┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐
│  App Mobile     │  │  Admin Panel    │  │  Supabase Cloud │
│  (Expo/RN)      │  │  (Vite/React)   │  │  (local em dev) │
└────────┬────────┘  └────────┬────────┘  └────────┬────────┘
         │                     │                    │
         │  JS client         │  JS client         │
         └──────────┬──────────┘                   │
                    │                              │
                    ▼                              │
         ┌──────────────────────┐                  │
         │  @supabase/supabase-js│◄────────────────┘
         │  (anon key + JWT)    │
         └──────────────────────┘
                    │
                    ▼
         ┌──────────────────────┐
         │ Postgres + Auth + RLS │
         │ Storage + RPCs        │
         └──────────────────────┘
```

## Atores e papéis (coluna `profiles.tipo_usuario`)

| Tipo       | Onde entra      | O que pode                                              |
| ---------- | --------------- | ------------------------------------------------------- |
| `cliente`  | app mobile tabs | Navegar, favoritar, resgatar, visualizar sua carteira   |
| `lojista`  | app mobile (lojista) | Configurar loja, criar cupons, escanear QR para validar |
| `admin`    | admin-panel     | Ler/moderar todo o sistema                              |
| `master`   | admin-panel     | Mesmas permissões de admin (superconjunto simbólico)    |

Enum no banco: ver [[01-Database/Schema Geral#Enums]].

## Fluxo de abertura do app

1. `app/_layout.tsx` chama `supabase.auth.getSession()`.
2. Se **sem sessão** e na raiz → redireciona para `/(tabs)` (cliente anônimo pode navegar).
3. Se **com sessão**:
   - Lê `profiles.tipo_usuario`
   - `lojista` → `/(lojista)`
   - qualquer outro → `/(tabs)`
4. `SplashScreen.hideAsync()` com failsafe de 3s.

Ver [[Fluxo de Autenticação]] para detalhes.

## Decisões arquiteturais importantes

| Decisão | Motivo |
| ------- | ------ |
| **RPC `redeem_user_coupon` ao invés de update direto** | Evita race conditions e confiar em filtros do cliente. Faz validação atômica (QR existe, não resgatado, não expirado, lojista é dono). Ver [[01-Database/RPCs#redeem_user_coupon]]. |
| **Cupons sem estoque (quantidade desabilitada)** | Migration `20260421` removeu o trigger `decrement_coupon_availability` — só `data_validade` importa agora. Colunas `quantidade_total`/`quantidade_disponivel` viraram nullable mas ainda existem por legado. |
| **Trigger `handle_new_user` com `row_security = off`** | Durante signup, `auth.uid()` é NULL, então RLS bloquearia o INSERT em `profiles`. |
| **Função `is_admin_or_master()`** | Evita recursão infinita quando uma policy em `profiles` consulta `profiles`. |
| **`upsert_own_store` RPC** | Contorna race condition de RLS durante cadastro de lojista. |
| **Policy consolidada `Admins can update stores`** | Abrange lojista dono + admin/master. Antiga `Lojistas can update own store` foi removida (migration `20260419`). |
| **Splash failsafe 3s** | Se `checkUser` travar, splash some mesmo assim. |

## Pontos de integração externos

- **Google Maps**: `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` em `app.json` → usado por `react-native-maps` nas telas `categorias.tsx` e `(lojista)/configurar-local.tsx`.
- **Supabase self-hosted local em dev**: `lib/supabase.ts` detecta IP do Expo e aponta para `:54321` — ver [[04-Hooks-Lib/lib-supabase]].
- **Expo Location**: pede permissão foreground no home para reverse geocoding do nome da cidade.

## Links
- [[Estrutura de Pastas]]
- [[Roteamento e Navegação]]
- [[Fluxo de Autenticação]]
- [[00-HOME]]
