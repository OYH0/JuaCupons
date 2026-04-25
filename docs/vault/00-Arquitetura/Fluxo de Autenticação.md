---
tags: [arquitetura, auth, supabase]
updated: 2026-04-18
---

# Fluxo de Autenticação

## Clientes usados

- `supabase.auth.signUp({ email, password, options: { data: { ... } } })` — com metadata
- `supabase.auth.signInWithPassword({ email, password })`
- `supabase.auth.signOut()`
- `supabase.auth.getSession()` — inicialização
- `supabase.auth.onAuthStateChange((event, session) => ...)` — listener

## Signup — `app/cadastro.tsx`

Multi-step (stepper):

1. **Nome completo**
2. **CPF** — formatado progressivo (`formatCPF`), validado com regex matemático e checado contra `check_cpf_exists` RPC
3. **Tipo** — `cliente` ou `lojista`
4. **(se lojista) Dados da loja** — nome, CNPJ, categoria, endereço
5. **Credenciais** — email + senha (+ toggle visibilidade)

Ao submit:

```ts
supabase.auth.signUp({
  email, password,
  options: {
    data: {
      nome, cpf,
      tipo_usuario: 'cliente' | 'lojista',
      loja_nome, loja_categoria, loja_endereco, loja_cnpj  // só se lojista
    }
  }
})
```

Trigger `handle_new_user` (ver [[01-Database/Functions e Triggers]]) lê esse metadata e:
- Insere em `profiles` (com CPF)
- Se `tipo_usuario='lojista'` e `loja_nome` presente → insere em `stores` com `status_verificacao='pendente'`

## Login — `app/login.tsx`

Multi-step: landing → email → senha.

Após `signInWithPassword` sucesso:
1. Lê `profiles.tipo_usuario` do usuário.
2. `router.replace('/(lojista)' ou '/(tabs)')`.

Trata AuthApiError de refresh token suprimindo logs (`LogBox.ignoreLogs` no [app/_layout.tsx](../../../app/_layout.tsx:9)).

## Gate raiz

Ver [[Roteamento e Navegação#Gate de autenticação]].

Pontos a lembrar:
- Só redireciona na raiz (`/`, `/index`) — outras rotas (ex: `/loja/[id]`, `/login`) não são sequestradas.
- `SplashScreen.preventAutoHideAsync()` com failsafe de 3s.
- Se `getSession` falhar → `signOut()` forçado + volta a `/(tabs)`.

## Cadastro de lojista — race condition resolvida

**Problema**: Durante o trigger `handle_new_user`, `auth.uid()` é NULL, então RLS bloqueava INSERT em `profiles` e `stores`.

**Solução**: Função declarada com `SECURITY DEFINER SET row_security = off SET search_path = public`.

**Migration relevante**: `20260408000000_fix_store_creation_on_signup.sql` + `20260411085400_add_cpf_to_handle_new_user.sql`.

Também há RPC auxiliar `upsert_own_store(p_nome, p_categoria, p_endereco, p_cnpj)` para casos em que o lojista completa dados depois (ver [[01-Database/RPCs]]).

## Storage de sessão

`lib/supabase.ts` configura:

```ts
auth: {
  storage: AsyncStorage,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,  // app não lida com deep links de email
}
```

## Logout

`await supabase.auth.signOut()` → listener global em `app/_layout.tsx` captura `SIGNED_OUT` → `router.replace('/(tabs)')`.

## Links
- [[Visão Geral]]
- [[01-Database/Functions e Triggers]]
- [[02-Telas/Auth e Cadastro]]
- [[04-Hooks-Lib/lib-supabase]]
- [[00-HOME]]
