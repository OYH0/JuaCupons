---
tags: [feature, favoritos]
updated: 2026-04-18
---

# Favoritos

Tabela: `store_favorites` (ver [[01-Database/Tabelas#store_favorites]]).

## Onde o usuário favorita

- [[02-Telas/Loja Pública]] — botão de coração no cabeçalho
  - Toggle: se já existe → DELETE, senão → INSERT

## Onde as favoritas aparecem

- [[02-Telas/Cliente - Tabs#Home]] — seção "Suas Favoritas" (FlatList horizontal, top 10 join `stores (...)`)
- [[02-Telas/Cliente - Tabs#Lojas]] — filtro especial `filter='Meus Favoritos'` via query param

## Queries típicas

```ts
// Check favorito
supabase.from('store_favorites')
  .select('id_loja')
  .eq('id_usuario', userId)
  .eq('id_loja', storeId)
  .maybeSingle();

// Adicionar
supabase.from('store_favorites')
  .insert([{ id_usuario, id_loja }]);

// Remover
supabase.from('store_favorites')
  .delete()
  .eq('id_usuario', userId)
  .eq('id_loja', storeId);

// Listar com join
supabase.from('store_favorites')
  .select('stores (id, nome, logo_url, categoria)')
  .eq('id_usuario', userId);
```

## RLS

Usuário só vê/modifica seus próprios favoritos. Admin **não** tem policy de SELECT — admin-panel não mostra favoritos alheios.

## Primary key composta

`(id_usuario, id_loja)` — não há `id` único. Para remover, usa as duas chaves.

## Links
- [[01-Database/Tabelas]]
- [[01-Database/RLS e Policies]]
- [[02-Telas/Loja Pública]]
- [[00-HOME]]
