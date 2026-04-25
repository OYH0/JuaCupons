---
tags: [telas, publico, loja]
updated: 2026-04-18
---

# Loja Pública — `/loja/[id]`

Arquivo: [app/loja/[id].tsx](../../../app/loja/[id].tsx).

## Papel

Página de detalhe da loja, acessível publicamente (mesmo sem login). Acessada a partir de qualquer card de loja (Home, Categorias, Lojas).

## Estrutura

1. **Hero banner** — `banner_url` da loja (ou gradient fallback teal) com overlay
2. **Cabeçalho** — avatar com border turquesa sobre o banner, nome, categoria, endereço
3. **Botão de favoritar** (coração) — check + insert/delete em `store_favorites`
4. **Lista de cupons ativos** — coupon cards com `titulo`, `desconto_percentual`, `data_validade`, badge "Premium" se `is_premium`
5. **Botão "Resgatar"** em cada cupom → [[04-Hooks-Lib/lib-redeemCoupon]]

## Queries

- `stores` select single `.eq('id', id)` (carrega loja)
- `coupons` eq `id_loja` gt `data_validade` (ativos)
- `store_favorites` eq `id_usuario` eq `id_loja` (check favorite, só se logado)

## Navegação

- `router.back()` via arrow
- Resgatar deslogado → `Alert` → `router.push('/login')`

## Animação

`Stack.Screen` no layout raiz define `animation: 'fade_from_bottom'` para essa rota especificamente.

## Links
- [[Cliente - Tabs]]
- [[04-Hooks-Lib/lib-redeemCoupon]]
- [[05-Features/Favoritos]]
- [[00-HOME]]
