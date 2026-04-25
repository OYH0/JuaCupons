---
tags: [lib, cupom, resgate, cliente]
updated: 2026-04-18
---

# `lib/redeemCoupon.ts`

Arquivo: [lib/redeemCoupon.ts](../../../lib/redeemCoupon.ts).

## Assinatura

```ts
type RedeemResult = 'success' | 'duplicate' | 'unauthenticated' | 'unavailable' | 'error';

interface RedeemOptions {
  onRequireLogin?: () => void;
  onSuccess?: () => void;
}

async function redeemCoupon(couponId: string, options?: RedeemOptions): Promise<RedeemResult>
```

## Fluxo

1. `getSession()` → se sem user, mostra Alert ("Faça login") + chama `onRequireLogin` se clicar no botão
2. Check dedupe: `select id from user_coupons where id_usuario=X and id_cupom=Y limit 1`
3. Se duplicado → Alert "Você já possui este cupom"
4. `insert({ id_usuario, id_cupom, status: 'disponivel' })`
5. Trata erro `disponibilidade` → Alert "Esgotado" (**legado** — trigger foi removido, mas o check ficou)
6. Sucesso → Alert "Cupom Resgatado! 🎉" + `onSuccess`

## Diferença vs RPC de resgate

Este é o **cliente resgatando do app** (inserção em `user_coupons`).

A RPC `redeem_user_coupon` é o **lojista validando no scanner** (UPDATE de status para `resgatado`).

## Usado em

- [[02-Telas/Cliente - Tabs#Home]] — botões dos banners
- [[02-Telas/Loja Pública]] — botões de cada cupom

## Melhoria potencial

- O check de duplicado faz 2 round-trips (select + insert). Poderia ser só `.upsert` com `onConflict`, mas o Alert específico de "já possui" seria perdido.

## Links
- [[01-Database/RPCs#redeem_user_coupon]]
- [[05-Features/Resgate de Cupom]]
- [[00-HOME]]
