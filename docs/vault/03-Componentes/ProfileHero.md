---
tags: [componente, perfil]
updated: 2026-04-18
---

# ProfileHero

Arquivo: [components/ProfileHero.tsx](../../../components/ProfileHero.tsx).

## Papel

Header de perfil com banner + avatar grande sobreposto + nome + subtítulo + badge + ação primária.

## Props

| Prop | Tipo | Descrição |
| ---- | ---- | --------- |
| `bannerUri` | string? | URL do banner; se null → gradient teal |
| `avatarUri` | string? | URL do avatar |
| `avatarInitial` | string? | Letra inicial (fallback) |
| `avatarIcon` | FontAwesome name | Ícone fallback (default `user`) |
| `name` | string | Nome principal |
| `subtitle` | string? | Subtítulo |
| `badge` | ReactNode? | Badge abaixo do nome |
| `primaryActionLabel` | string? | Texto do botão link |
| `onPrimaryAction` | () => void | |
| `errorMsg` | string? | Mensagem de erro (substitui conteúdo) |
| `onRetry` | () => void | Retry link |

## Visual

- Banner altura `170 + insets.top`
- Gradient fallback: `['#0d9488', '#14b8a6', '#2dd4bf']`
- Overlay `rgba(15, 118, 110, 0.15)` sobre o banner
- InfoCard com `marginTop: -64` (quebra o banner)
- Avatar circular 88×88 com border branca 5px, posicionado `top: -44` (sobrepõe o card)
- Shadow teal sob o avatar
- Link com background `#f0fdfa` (teal mais claro)

## Usado em

- [[02-Telas/Cliente - Tabs#Profile]]
- [[02-Telas/Lojista#Profile Lojista]]

## Links
- [[AnimatedHeaderLayout]]
- [[00-HOME]]
