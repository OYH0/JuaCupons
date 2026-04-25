---
tags: [lib, cupom]
updated: 2026-04-18
---

# `lib/couponCounts.ts`

Arquivo: [lib/couponCounts.ts](../../../lib/couponCounts.ts).

## Assinatura

```ts
async function fetchCouponCounts(storeIds: string[]): Promise<Record<string, number>>
```

## Comportamento

1. Early return `{}` se array vazio
2. `supabase.from('coupons').select('id_loja').in('id_loja', storeIds).gt('data_validade', now())`
3. Agrega contagem por `id_loja` no JS

Retorna mapa `{ [storeId]: count }`. Stores sem cupons **não aparecem no mapa** — consumidores usam `counts[id] ?? 0`.

## Usado em

- [[02-Telas/Cliente - Tabs#Home]] — enriquece `allStores` com `coupon_count`
- [[02-Telas/Cliente - Tabs#Categorias]] — mesmo uso

## Trade-off

Consulta única por página. Se o dataset for grande, a query pode retornar MB de `id_loja`s (um por cupom ativo). Alternativa: RPC com `GROUP BY` no banco. Por enquanto OK para o volume esperado.

## Links
- [[StoreListCard]]
- [[00-HOME]]
