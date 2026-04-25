---
tags: [hook, auth, profile]
updated: 2026-04-18
---

# `useProfile`

Arquivo: [hooks/use-profile.ts](../../../hooks/use-profile.ts).

## Assinatura

```ts
function useProfile(): {
  session: Session | null;
  profile: { nome: string; pontos_masters: number } | null;
  loading: boolean;
  errorMsg: string | null;
  reload: () => Promise<void>;
}
```

## Comportamento

1. `supabase.auth.getSession()` no mount → set session + load profile
2. `supabase.auth.onAuthStateChange` → atualiza session + recarrega profile (ou zera)
3. `loadProfile(userId)`: `select('nome, pontos_masters').eq('id', userId).maybeSingle()`
4. `reload()` chamável pelo consumidor
5. `cancelled` ref para evitar setState pós-unmount

## Usado em

- [[02-Telas/Cliente - Tabs#Profile]]
- [[02-Telas/Lojista#Profile Lojista]]

## Limitações

- Só retorna `nome` e `pontos_masters`. Se precisar de `cpf`, `tipo_usuario`, etc., **estender o select** aqui.
- Não expõe `tipo_usuario` — telas que precisam disso (ex: gate de auth) fazem query separada.

## Links
- [[lib-supabase]]
- [[use-lojista-store]]
- [[00-HOME]]
