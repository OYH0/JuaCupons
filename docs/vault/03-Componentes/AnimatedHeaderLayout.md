---
tags: [componente, layout]
updated: 2026-04-18
---

# AnimatedHeaderLayout

Arquivo: [components/AnimatedHeaderLayout.tsx](../../../components/AnimatedHeaderLayout.tsx).

## Papel

Wrapper padrão para telas secundárias: header teal fixo opcional + ScrollView + footer sticky opcional.

## Props

| Prop | Tipo | Descrição |
| ---- | ---- | --------- |
| `title` | string | Título centralizado no header |
| `rightComponent` | ReactNode | Slot à direita do header |
| `headerExtra` | ReactNode | (não usado atualmente) |
| `children` | ReactNode | Conteúdo do ScrollView |
| `bgColor` | string | (não usado atualmente — sempre `#f8fafc`) |
| `maxHeight` | number | (não usado) |
| `noTopInset` | boolean | Ignora `insets.top` |
| `showHeader` | boolean | Mostra o header teal com back + title |
| `footer` | ReactNode | Footer fixo no rodapé |
| `onEndReached` | () => void | Callback quando scroll chega perto do fim |

## Comportamento

- Header teal `#0d9488` com `arrow-left` que chama `router.back()`
- `paddingTop` dinâmico baseado em `insets.top`
- Se `footer` → conteúdo ganha `paddingBottom: 24`, senão `120` (para não bater na tab bar)
- `onEndReached` dispara quando `layoutMeasurement.height + contentOffset.y >= contentSize.height - 300`

## Usado em

- [[02-Telas/Cliente - Tabs#Profile]] — wrap do perfil cliente
- `app/(tabs)/wallet.tsx` — carteira
- Telas secundárias do lojista **não** usam (preferência do usuário: tela inteira sem wrapper de card — ver [[07-Convenções/Preferências do Usuário]])

## Links
- [[ProfileHero]]
- [[00-HOME]]
