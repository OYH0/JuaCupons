---
tags: [telas, auth]
updated: 2026-04-18
---

# Auth e Cadastro

Fluxo descrito também em [[00-Arquitetura/Fluxo de Autenticação]].

## Login — [app/login.tsx](../../../app/login.tsx)

Multi-step:
1. **Landing** — logo/hero + botão "Entrar" + link "Criar conta"
2. **Email** — input com floating label + back arrow animado
3. **Senha** — input com toggle de visibilidade

Ao submit:
```ts
await supabase.auth.signInWithPassword({ email, password })
// lê profiles.tipo_usuario
router.replace('/(lojista)' ou '/(tabs)')
```

Trata `AuthApiError` de refresh token (logs suprimidos no root via `LogBox.ignoreLogs`).

## Cadastro — [app/cadastro.tsx](../../../app/cadastro.tsx)

Multi-step (maior tela):

1. **Nome completo**
2. **CPF** — `formatCPF` progressivo + validação regex + RPC `check_cpf_exists`
3. **Tipo** — seletor `cliente` / `lojista`
4. **Se lojista, dados da loja**:
   - nome da loja
   - CNPJ (com `formatCNPJ`)
   - categoria (chips)
   - endereço
5. **Credenciais** — email + senha (toggle)

Submit:
```ts
await supabase.auth.signUp({
  email, password,
  options: { data: {
    nome, cpf, tipo_usuario,
    loja_nome, loja_categoria, loja_endereco, loja_cnpj
  }}
})
```

Trigger `handle_new_user` (ver [[01-Database/Functions e Triggers]]) faz o resto.

UI: floating labels, back arrow animado, progress indicator, password toggle, picker de tipo visualmente destacado.

## Editar Perfil — [app/editar-perfil.tsx](../../../app/editar-perfil.tsx)

Só edita **nome** por enquanto. Fields readonly: email (do auth), CPF.

Header teal. Query: `profiles` select nome/cpf + update nome.

## Links
- [[Fluxo de Autenticação]]
- [[Cliente - Tabs]]
- [[Lojista]]
- [[04-Hooks-Lib/lib-formatters]]
- [[00-HOME]]
