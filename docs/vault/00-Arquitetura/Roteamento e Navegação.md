---
tags: [arquitetura, roteamento, expo-router]
updated: 2026-04-18
---

# Roteamento e Navegação

## Expo Router — file-based routing

Cada arquivo em `app/` vira rota. Parênteses são **grupos sem URL**.

## Árvore de rotas

| Caminho | Arquivo | Quem |
| ------- | ------- | ---- |
| `/(tabs)` | [app/(tabs)/_layout.tsx](../../../app/(tabs)/_layout.tsx) | Cliente / anônimo |
| `/(tabs)` (index) | `(tabs)/index.tsx` | Home |
| `/(tabs)/categorias` | `(tabs)/categorias.tsx` | Mapa + filtros |
| `/(tabs)/lojas` | `(tabs)/lojas.tsx` | Catálogo |
| `/(tabs)/wallet` | `(tabs)/wallet.tsx` | Carteira |
| `/(tabs)/profile` | `(tabs)/profile.tsx` | Perfil cliente |
| `/(lojista)` | [app/(lojista)/_layout.tsx](../../../app/(lojista)/_layout.tsx) | Lojista |
| `/(lojista)` (index) | `(lojista)/index.tsx` | Dashboard lojista |
| `/(lojista)/scanner` | Camera QR |
| `/(lojista)/criar-cupom` | Form cupom |
| `/(lojista)/credenciamento` | Upload doc verificação |
| `/(lojista)/configurar-loja` | Dados básicos |
| `/(lojista)/configurar-local` | Mapa + pin |
| `/(lojista)/profile` | Perfil lojista |
| `/(lojista)/notificacoes` | Resgates recentes |
| `/login` | [app/login.tsx](../../../app/login.tsx) | Auth |
| `/cadastro` | [app/cadastro.tsx](../../../app/cadastro.tsx) | Signup |
| `/editar-perfil` | [app/editar-perfil.tsx](../../../app/editar-perfil.tsx) | Cliente |
| `/notificacoes` | [app/notificacoes.tsx](../../../app/notificacoes.tsx) | Cliente |
| `/loja/[id]` | [app/loja/[id].tsx](../../../app/loja/[id].tsx) | Público |
| `/modal` | Modal genérico |

## Layout raiz

[app/_layout.tsx](../../../app/_layout.tsx):

```tsx
<Stack screenOptions={{ headerShown: false }} initialRouteName="(tabs)">
  <Stack.Screen name="index" />
  <Stack.Screen name="(tabs)" />
  <Stack.Screen name="(lojista)" />
  <Stack.Screen name="loja/[id]" options={{ animation: 'fade_from_bottom' }} />
  <Stack.Screen name="login" />
  <Stack.Screen name="modal" options={{ presentation: 'modal', title: 'Modal' }} />
</Stack>
```

`unstable_settings = { anchor: '(tabs)' }` garante back gesture volta às tabs.

## Gate de autenticação

No `_layout.tsx` raiz:

1. Aguarda `useRootNavigationState()` ficar pronto.
2. Só redireciona se `pathname` é raiz (`/`, `/index`, vazio) — **não sequestra** `/loja/[id]` ou `/login`.
3. Chama `supabase.auth.getSession()` + lê `profiles.tipo_usuario`.
4. `lojista` → `/(lojista)`. Demais → `/(tabs)`.
5. `onAuthStateChange` com evento `SIGNED_OUT` → `/(tabs)`.

## Tab bars

### Cliente — [app/(tabs)/_layout.tsx](../../../app/(tabs)/_layout.tsx)

5 tabs: Home, Categorias, **Lojas (botão central elevado)**, Meus Cupons, Perfil.  
Cor ativa `#0d9488`, inactive `#9ca3af`, fundo branco, border radius 16 no wrapper do ícone ativo, badge pontinho vermelho no ticket.

### Lojista — [app/(lojista)/_layout.tsx](../../../app/(lojista)/_layout.tsx)

Tab bar customizada com botão circular central **scanner** destacado. Telas secundárias (criar-cupom, credenciamento, configurar-loja, configurar-local, notificacoes) **não** aparecem na tab bar — `href: null`.

## Padrões de navegação

| Origem | Destino | Comando |
| ------ | ------- | ------- |
| Home cliente | Detalhe loja | `router.push('/loja/' + id)` |
| Home cliente | Login | `router.push('/login')` |
| Home cliente | Notificações | `router.push('/notificacoes')` |
| Profile cliente | Editar | `router.push('/editar-perfil')` |
| Categorias com filtro | `push({ pathname: '/(tabs)/categorias', params: { filter: nome } })` |
| Layout raiz (auth) | `router.replace(...)` — evita voltar pra splash |
| Lojista profile | Configurar | `/configurar-loja`, `/configurar-local`, `/credenciamento` |
| Logout | `supabase.auth.signOut()` → listener → `/(tabs)` |

## Memorizado

> Telas **secundárias do lojista** (criar-cupom, credenciamento, configurar-loja, configurar-local, notificações) devem ocupar tela inteira — **sem wrapper de card**. Conforme preferência confirmada do usuário. Ver [[07-Convenções/Preferências do Usuário]].

## Links
- [[Visão Geral]]
- [[Fluxo de Autenticação]]
- [[02-Telas/Cliente - Tabs]]
- [[02-Telas/Lojista]]
- [[00-HOME]]
