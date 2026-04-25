---
tags: [hook, lojista, store]
updated: 2026-04-18
---

# `useLojistaStore`

Arquivo: [hooks/use-lojista-store.ts](../../../hooks/use-lojista-store.ts).

## Assinatura

```ts
function useLojistaStore(): {
  store: LojistaStore | null;
  loading: boolean;
  errorMsg: string | null;
  reload: () => Promise<void>;
}

interface LojistaStore {
  id, nome, categoria, endereco,
  logo_url, banner_url, status_verificacao
}
```

## Comportamento

1. `getSession()` → se não houver user, `store=null`
2. `select('id, nome, categoria, endereco, logo_url, banner_url, status_verificacao')`
3. `.eq('id_lojista', session.user.id).limit(1).maybeSingle()`
4. Retorna `reload` para refresh manual (sem listener automático)

## Usado em

- [[02-Telas/Lojista#Dashboard]]
- [[02-Telas/Lojista#Profile Lojista]]

## Casos de uso

- Combinar com `useFocusEffect(() => reload())` no dashboard para refresh ao voltar de uma tela de configuração.

## Links
- [[use-profile]]
- [[lib-supabase]]
- [[00-HOME]]
