---
tags: [lib, supabase]
updated: 2026-04-18
---

# `lib/supabase.ts`

Arquivo: [lib/supabase.ts](../../../lib/supabase.ts).

## Exports

- `supabase: SupabaseClient` — cliente único compartilhado
- `resolveStorageUrl(url)` — reescreve o host de URLs públicas de Storage (`/storage/v1/object/{public,sign,authenticated}/...`) para o host do cliente atual. Necessário em dev porque uploads feitos do emulador salvam `10.0.2.2:54321` no DB, e o celular físico (que conecta via IP LAN) não resolve esse host. Usar **sempre** ao passar `logo_url`/`banner_url`/`documento_url` vindos do DB para `<Image source={{ uri }} />`. Em prod é no-op (host externo é idêntico). Componentes já integrados: `ProfileHero`, `StoreListCard`. Sites diretos: `app/(tabs)/index.tsx`, `app/(tabs)/categorias.tsx`, `app/loja/[id].tsx`, `app/(lojista)/configurar-loja.tsx`, `app/(lojista)/credenciamento.tsx`.

## Resolução de URL

```
1. Se EXPO_PUBLIC_SUPABASE_URL está definido → usa ele
2. Em __DEV__:
   a. Se dispositivo físico → pega IP via Constants.expoConfig.hostUri → http://<IP>:54321
   b. Emulador Android → http://10.0.2.2:54321 (aponta para localhost do host)
3. Em produção sem env → throw
```

Log em dev: `[Supabase] Conectando em: ${url}`.

## Config de auth

```ts
auth: {
  storage: AsyncStorage,
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,
}
```

`detectSessionInUrl = false` porque o app **não lida com deep links** de recuperação de senha (ainda).

## Env vars necessárias

Em `.env`:
```
EXPO_PUBLIC_SUPABASE_URL=...        # opcional em dev
EXPO_PUBLIC_SUPABASE_ANON_KEY=...   # obrigatório
EXPO_PUBLIC_GOOGLE_MAPS_API_KEY=... # para Android maps
```

Ver `.env.example`.

## Polyfill necessário

`import 'react-native-url-polyfill/auto'` no topo — o Supabase SDK precisa de `URL`/`URLSearchParams` do WebAPI.

## Links
- [[use-profile]]
- [[use-lojista-store]]
- [[00-Arquitetura/Fluxo de Autenticação]]
- [[00-HOME]]
