---
tags: [componente, store, card]
updated: 2026-04-18
---

# StoreListCard

Arquivo: [components/StoreListCard.tsx](../../../components/StoreListCard.tsx).

## Papel

Card de loja para listas verticais (home, categorias, lojas). **Não tem cover/banner colorido no topo** — preferência explícita do usuário.

## Props

```ts
interface StoreListItem {
  id: string;
  nome: string;
  logo_url: string | null;
  categoria: string | null;
  coupon_count?: number;  // calculado via fetchCouponCounts
}

interface Props {
  item: StoreListItem;
  onPress: (id: string) => void;
}
```

## Estrutura visual

```
┌────────────────────────────────────────────┐
│ [LOGO] Nome da Loja              chevron › │
│        [CATEGORIA] • [5 cupons]            │
└────────────────────────────────────────────┘
```

- LOGO: 56×56 rounded 14. Se `logo_url` → Image. Senão → LinearGradient com `getCategoryMeta(categoria).gradient` + primeira letra do nome.
- **CAT badge**: pill com `softBg` + `color` de [[04-Hooks-Lib/categoryMeta]]
- **Coupon badge**: `ticket` + "N cupom/cupons" (só se `count > 0`), senão "Sem cupons"
- Chevron à direita

## Usado em

- [[02-Telas/Cliente - Tabs#Home]] (seção "Todas as lojas")
- [[02-Telas/Cliente - Tabs#Lojas]] (catálogo)
- [[02-Telas/Cliente - Tabs#Categorias]] (bottom sheet)

## Decisão de design — IMPORTANTE

> **Memorizado**: listas de lojas em `lojas.tsx` e `categorias.tsx` **não** devem usar cover/banner colorido no topo dos cards. Manter o visual clean do `StoreListCard` como está. Ver [[07-Convenções/Preferências do Usuário]].

## Links
- [[categoryMeta]]
- [[00-HOME]]
