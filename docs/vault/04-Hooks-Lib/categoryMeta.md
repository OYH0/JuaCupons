---
tags: [constantes, categorias, design-system]
updated: 2026-04-18
---

# `constants/categoryMeta.ts`

Arquivo: [constants/categoryMeta.ts](../../../constants/categoryMeta.ts).

## Export principal

```ts
function getCategoryMeta(name: string | null | undefined): CategoryMeta

interface CategoryMeta {
  icon: FontAwesome icon name;
  color: string;        // cor sólida
  softBg: string;       // cor de fundo suave (pill bg)
  gradient: [string, string];  // degradê do card
}
```

## Estratégia de lookup

1. Se `name` null/undefined → `DEFAULT_META` (cinza)
2. Match exato no `META` registry
3. Match case-insensitive
4. Match substring (`'Alimentação e Bebidas'` casa `'Alimentação'`)
5. Fallback: hash do nome → escolhe entre `FALLBACK_PALETTE[6]`

## Categorias mapeadas (16)

| Categoria | Icon | Color |
| --------- | ---- | ----- |
| Supermercado | shopping-cart | `#ea580c` |
| Saúde | heartbeat | `#0d9488` |
| Automotivo | car | `#7c3aed` |
| Padarias | coffee | `#ca8a04` |
| Mercado e Conveniência | shopping-basket | `#8b5cf6` |
| Alimentação | cutlery | `#ef4444` |
| Farmácia | medkit | `#16a34a` |
| Vestuário | shopping-bag | `#db2777` |
| Beleza | diamond | `#e11d48` |
| Tecnologia | laptop | `#2563eb` |
| Pet Shop | paw | `#f59e0b` |
| Restaurante | cutlery | `#dc2626` |
| Lanchonete | coffee | `#d97706` |
| Academia | heartbeat | `#059669` |
| Serviços | wrench | `#475569` |
| Lazer | gamepad | `#0891b2` |

## Fallback palette (rotativa via hash)

6 paletas: tag (sky), bookmark (orange), gift (teal), star (yellow), th (pink), cube (indigo).

## Usado em

- [[03-Componentes/StoreListCard]] — pill + gradient fallback do logo
- [[04-Hooks-Lib/use-categories]] — enriquece lista de categorias
- [[02-Telas/Cliente - Tabs#Home]] — grid grande + sticky pill
- [[02-Telas/Cliente - Tabs#Categorias]] — filtros

## Nota

Se adicionar nova categoria no banco, **preferir adicioná-la aqui também** para obter ícone/cor certos. Sem isso, cai no fallback (que ainda é consistente por hash).

## Links
- [[use-categories]]
- [[StoreListCard]]
- [[00-HOME]]
