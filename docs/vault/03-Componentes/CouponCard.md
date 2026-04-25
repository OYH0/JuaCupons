---
tags: [componente, cupom, card, legacy]
updated: 2026-04-18
---

# CouponCard

Arquivo: [components/CouponCard.tsx](../../../components/CouponCard.tsx).

## Status

Componente **legado** de uma versão anterior. Telas novas implementam seus próprios cards inline (home, loja/[id], wallet). Mantido por compatibilidade mas pouco usado.

## Props

- `storeName`
- `discount`
- `timeRemaining`
- `logoUrl`
- `onPress`

## UI

Flex row com avatar circular + stack de textos. Usa classes NativeWind/Tailwind.

## Recomendação

Se precisar alterar design de cupons, **edite os cards inline** nas telas que importam. Não refatore preventivamente para este componente a menos que o usuário peça.

## Links
- [[00-HOME]]
