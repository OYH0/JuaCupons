---
tags: [arquitetura, estrutura]
updated: 2026-04-18
---

# Estrutura de Pastas

## Raiz

```
JuaCupons/
├── app/                    # Expo Router (file-based)
├── admin-panel/            # Vite + React (workspace separado)
├── assets/                 # Imagens, fontes
├── components/             # Componentes React reutilizáveis
├── constants/              # Tema + categoryMeta
├── hooks/                  # Custom hooks
├── lib/                    # Clientes/util (supabase, uploads, redeem)
├── patches/                # patch-package overrides
├── scripts/                # reset-project, etc.
├── supabase/               # migrations + config.toml + seed
├── types/                  # types globais
├── app.json                # config Expo
├── tailwind.config.js      # NativeWind
├── metro.config.js         # NativeWind integration
├── babel.config.js         # jsx-transform + reanimated plugin
├── tsconfig.json           # paths: @/* → ./*
└── eslint.config.js
```

## [app/](../../../app/) — Expo Router

```
app/
├── _layout.tsx             # Stack raiz + auth gate
├── index.tsx               # Redirect entry
├── modal.tsx               # Genérico
├── login.tsx               # Auth login (multi-step)
├── cadastro.tsx            # Auth signup (multi-step com CPF)
├── editar-perfil.tsx       # Edit nome do profile
├── notificacoes.tsx        # Notif. cliente (cupons expirando)
├── (tabs)/                 # Grupo cliente
│   ├── _layout.tsx         # Bottom tab bar (5 abas)
│   ├── index.tsx           # Home (banners, favoritos, perto, todas)
│   ├── categorias.tsx      # Mapa + filtros
│   ├── lojas.tsx           # Catálogo com busca
│   ├── wallet.tsx          # Carteira + QR modal
│   └── profile.tsx         # Perfil cliente
├── (lojista)/              # Grupo lojista
│   ├── _layout.tsx         # Tab bar custom com scanner central
│   ├── index.tsx           # Dashboard (status, cupons ativos/histórico)
│   ├── scanner.tsx         # Camera QR → RPC redeem
│   ├── criar-cupom.tsx     # Form multi-step
│   ├── credenciamento.tsx  # Upload doc + status
│   ├── configurar-loja.tsx # Nome, CNPJ, categoria, logo, banner
│   ├── configurar-local.tsx# Mapa + pin customizável
│   ├── profile.tsx         # Perfil lojista
│   └── notificacoes.tsx    # Notif. lojista (resgates + estoque)
└── loja/
    └── [id].tsx            # Detalhe público da loja
```

Grupos `(tabs)` e `(lojista)` são **route groups** — parênteses não viram URL. Ver [[Roteamento e Navegação]].

## [components/](../../../components/)

| Arquivo | Uso |
| ------- | --- |
| `AnimatedHeaderLayout.tsx` | Wrapper com header teal fixo opcional + footer sticky |
| `ProfileHero.tsx`          | Banner + avatar + nome (usado em ambos profiles) |
| `StoreListCard.tsx`        | Card de loja em listas verticais |
| `CouponCard.tsx`           | Card simples legacy |
| `external-link.tsx`        | Link externo (template expo) |
| `haptic-tab.tsx`           | Template expo (não usado) |
| `hello-wave.tsx`           | Template expo (não usado) |
| `parallax-scroll-view.tsx` | Template expo (não usado) |
| `themed-text.tsx`          | Template expo (não usado) |
| `themed-view.tsx`          | Template expo (não usado) |
| `ui/`                      | Pasta template expo |

**Atenção**: arquivos marcados "template expo" vieram do starter e não são usados no app ativo. Ao editar o design, ignorá-los ou remover se possível.

## [hooks/](../../../hooks/)

| Arquivo | Retorna |
| ------- | ------- |
| `use-profile.ts` | session, profile (nome/pontos), loading, reload — com `onAuthStateChange` |
| `use-lojista-store.ts` | store do lojista logado — reload manual |
| `use-categories.ts` | categorias agregadas de `stores.categoria` + metadados de [[04-Hooks-Lib/categoryMeta]] |
| `use-color-scheme.ts` + `.web.ts` | light/dark (template expo) |
| `use-theme-color.ts` | Template expo |

## [lib/](../../../lib/)

| Arquivo | Função |
| ------- | ------ |
| `supabase.ts`     | Cliente com autoresolve de URL em dev |
| `redeemCoupon.ts` | Resgate cliente (insert em user_coupons + validações) |
| `couponCounts.ts` | Contagem de cupons ativos por loja |
| `formatters.ts`   | `formatCPF`, `formatCNPJ` |
| `imageUpload.ts`  | Upload com base64 → Supabase Storage |

## [constants/](../../../constants/)

- `theme.ts` — paleta light/dark (template expo, pouco usado)
- `categoryMeta.ts` — **crítico**: ícone, cor, gradiente por nome de categoria. Fallback com hash. Ver [[04-Hooks-Lib/categoryMeta]].

## [supabase/](../../../supabase/)

- `config.toml` — configuração do Supabase CLI local
- `seed.sql` — **vazio** (cadastros via app)
- `migrations/` — histórico cronológico. Ver [[01-Database/Migrations]].

## Links
- [[Visão Geral]]
- [[Roteamento e Navegação]]
- [[00-HOME]]
