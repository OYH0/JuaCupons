---
tags: [feature, gamificacao, cliente]
updated: 2026-04-18
---

# Total Economizado

Card de destaque na [[02-Telas/Cliente - Tabs#Home]] mostrando quanto o usuário já economizou.

## Cálculo

Só entra no total quando o cupom foi **efetivamente resgatado** pelo lojista (`status = 'resgatado'`).

```ts
const { data: redeemed } = await supabase
  .from('user_coupons')
  .select('coupons (valor_original, desconto_percentual)')
  .eq('id_usuario', session.user.id)
  .eq('status', 'resgatado');

const total = redeemed.reduce((acc, r) => {
  const c = r.coupons;
  if (!c?.valor_original || !c?.desconto_percentual) return acc;
  return acc + (Number(c.valor_original) * Number(c.desconto_percentual)) / 100;
}, 0);
```

Fórmula: `Σ (valor_original × desconto_percentual / 100)`.

## Dependências de schema

- `coupons.valor_original` — adicionado em `20260421000000_coupon_valor_original.sql` ([[01-Database/Migrations]])
- Cupons antigos podem **não ter** `valor_original` → filtrados no reduce (`if (!c?.valor_original)`)

## Visual

Card gradient teal `['#047857', '#0d9488', '#14b8a6']` com:
- Ícone troféu `fbbf24` (amarelo)
- Label "Você já economizou"
- Valor grande "R$ X,XX" com vírgula BR
- Hint "usando o JuaCupons 🎉"

Aparece **só se `totalSaved > 0`** — usuário novo não vê o card.

## Links
- [[Resgate de Cupom]]
- [[02-Telas/Cliente - Tabs#Home]]
- [[01-Database/Migrations]]
- [[00-HOME]]
