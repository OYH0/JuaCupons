---
tags: [telas, cliente, tabs]
updated: 2026-04-18
---

# Cliente — Tabs

Grupo [app/(tabs)/](../../../app/(tabs)/). Layout em [_layout.tsx](../../../app/(tabs)/_layout.tsx).

## Home — [index.tsx](../../../app/(tabs)/index.tsx)

Tela mais complexa do cliente. Seções em ordem:

1. **Header fixo** com nome da cidade (Expo Location + reverseGeocode) + sino de notificações com badge
2. **Sticky pill row** (aparece ao scrollar) — categorias em chips horizontais (animação `opacity` de 0→1 entre scrollY 30 e 110)
3. **4 categorias grandes em grid** (top 4 de `useCategories`) — `opacity` de 1→0 no mesmo range, com `scale` e `translateY`
4. **Card "Total economizado"** (LinearGradient teal) se `totalSaved > 0`
5. **Carrossel de destaques** — top 5 cupons ativos (banner_url ou fallback gradient), dots paginator
6. **Perto de você** — top 10 stores por nome, StoreLogoCard (logo + nome + categoria)
7. **Suas favoritas** — join `store_favorites` (só se logado)
8. **Todas as lojas** — paginação infinita (PAGE_SIZE=15), ordenadas por nome, com coupon_count via [[04-Hooks-Lib/lib-couponCounts]]

Queries:
- `coupons` gt data_validade order limit 5 (banners)
- `stores` order nome limit 10 (nearby)
- `store_favorites` select `stores (...)` eq id_usuario (favoritas)
- `coupons` count head lte 3 dias futuros (unreadCount)
- `user_coupons` eq id_usuario eq status='resgatado' com `coupons (valor_original, desconto_percentual)` (totalSaved)

Ver [[05-Features/Total Economizado]] para o cálculo.

Peculiar: scroll listener dispara `fetchMoreStores` quando `layoutMeasurement.height + contentOffset.y >= contentSize.height - 300`.

## Categorias — [categorias.tsx](../../../app/(tabs)/categorias.tsx)

Mapa interativo (`react-native-maps`) + filtros de categoria horizontais.

Estado: `stores`, `activeFilter`, markers clicáveis abrem a página da loja.  
Queries: `stores` + `fetchCouponCounts`.  
Filtro: `useMemo` filtrado por `activeFilter` via `useCategories`.

> **Memorizado**: essa tela **não** deve ter cover/banner colorido no topo dos cards. Manter o visual limpo. Ver [[07-Convenções/Preferências do Usuário]].

## Lojas — [lojas.tsx](../../../app/(tabs)/lojas.tsx)

Catálogo com busca e filtro de categoria (via `useCategories`).

- TextInput com clear button
- Category pills horizontais
- FlatList de `StoreListCard`
- Filtro especial: `filter='Meus Favoritos'` via param → join `store_favorites`

> **Memorizado**: idem — sem cover/banner colorido no topo dos cards.

## Wallet — [wallet.tsx](../../../app/(tabs)/wallet.tsx)

Carteira de cupons resgatados pelo usuário.

- Abas internas: **disponível** / **resgatado**
- Query: `user_coupons` select com join `coupons.stores (...)` eq `id_usuario`
- Realtime: `supabase.channel(...)` postgres_changes listener em `user_coupons`
- Modal com `QRCode` (react-native-qrcode-svg) + countdown timer
- `useFocusEffect` refetch ao voltar pra tela

Ver [[05-Features/Carteira e QR]].

## Profile — [profile.tsx](../../../app/(tabs)/profile.tsx)

Perfil do cliente.

- `useProfile` hook
- Badge com `pontos_masters` ("JuaPoints")
- Promo banner (gradient) convidando para virar lojista
- Menu items: Editar perfil, Meus cupons, Notificações, Sobre, Logout

Componentes: [[03-Componentes/AnimatedHeaderLayout]] + [[03-Componentes/ProfileHero]].

## Links
- [[Roteamento e Navegação]]
- [[Lojista]]
- [[Auth e Cadastro]]
- [[Loja Pública]]
- [[00-HOME]]
