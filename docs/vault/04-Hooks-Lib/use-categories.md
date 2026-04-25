---
tags: [hook, categorias]
updated: 2026-04-18
---

# `useCategories`

Arquivo: [hooks/use-categories.ts](../../../hooks/use-categories.ts).

## Assinatura

```ts
function useCategories(): {
  categories: Category[];
  loading: boolean;
}

interface Category extends CategoryMeta {
  name: string;
  count: number;
}
```

`CategoryMeta` vem de [[categoryMeta]].

## Comportamento

1. `supabase.from('stores').select('categoria')` — todas as lojas
2. Agrega counts por categoria (trim, skip vazios)
3. Ordena **por count desc, depois por nome asc**
4. Enriquece cada item com `getCategoryMeta(name)` → icon, color, softBg, gradient

## Usado em

- [[02-Telas/Cliente - Tabs#Home]] — top 4 categorias (grid grande + pill row sticky)
- [[02-Telas/Cliente - Tabs#Categorias]] — filtros
- [[02-Telas/Cliente - Tabs#Lojas]] — pills de filtro
- [[02-Telas/Auth e Cadastro#Cadastro]] — picker de categoria (lojista)

## Memorizado

> **Categorias dinâmicas + animação no home**: home top 5 categorias transforma em pill row no scroll. Sincronia visual já está implementada — não re-refatorar preventivamente. Ver [[07-Convenções/Preferências do Usuário]].

## Nota técnica

A implementação atual consulta **todas** as categorias do banco (não filtra por cidade/localização). Se o catálogo crescer muito, considerar paginar ou agregar via RPC.

## Links
- [[categoryMeta]]
- [[00-HOME]]
