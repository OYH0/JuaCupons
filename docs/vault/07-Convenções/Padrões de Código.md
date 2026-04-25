---
tags: [convencoes, codigo, padroes]
updated: 2026-04-18
---

# Padrões de Código

## TypeScript

- `tsconfig.json` define alias `@/*` → `./` (raiz do projeto)
- Imports usam `@/lib/...`, `@/components/...`, `@/hooks/...`
- `strict: true` (React 19 + Expo 54 SDK padrão)

## Estado

- **Local por tela**: `useState` + `useEffect`
- **Compartilhado de sessão/profile**: `useProfile` / `useLojistaStore`
- **Sem Redux/Zustand/Jotai**

## Queries Supabase

Padrão inline no componente:

```ts
const { data, error } = await supabase
  .from('table')
  .select('col1, col2, relation (col3)')
  .eq('foo', bar)
  .limit(10);
```

Joins implícitos via `relation (...)` — Supabase resolve via FK.

## Realtime

Usado **só** em wallet.tsx:
```ts
supabase.channel('user_coupons_user_X')
  .on('postgres_changes', { event: '*', schema: 'public', table: 'user_coupons', filter: `id_usuario=eq.${userId}` }, refetch)
  .subscribe();
```

## Tratamento de erros

- `Alert.alert(titulo, mensagem)` nativo — padrão
- Em telas, `errorMsg` em `useState` para mostrar card de erro
- Em RPC, erros vêm como `error.message` string (ex: `'coupon_already_used'`)

## Navegação

```ts
const router = useRouter();
router.push('/loja/' + id);
router.push({ pathname: '/(tabs)/categorias', params: { filter: 'Alimentação' } });
router.replace('/(tabs)');  // só gate raiz
router.back();
```

## Formulários

Sem lib — controle manual com `useState` por field. Formatters inline via `lib/formatters.ts`. Validação inline.

## Estilos

Mix intencional:
- **`StyleSheet.create`** — padrão dominante
- **NativeWind (`className="..."`)** — em alguns componentes legados (`CouponCard.tsx`)

Se editar, seguir o padrão da tela existente. Não migrar Tailwind → StyleSheet ou vice-versa sem pedir.

## Animações

- `Animated` (RN) para animações leves de scroll (home)
- `react-native-reanimated` importado no root (via `import 'react-native-reanimated'`) mas não há uso explícito de worklets em código aplicativo ainda — pode mudar

## Uploads

Sempre via `lib/imageUpload.ts`. Ver [[04-Hooks-Lib/lib-imageUpload]].

## Padrão de datas

- `data_validade` sempre `timestamptz`
- Query filter: `.gt('data_validade', new Date().toISOString())`
- Display: `.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })`

## Convenções de nome em português

Colunas e comentários em português. Código e identificadores em inglês quando fazem sentido.

- `profiles.nome` / `tipo_usuario` / `pontos_masters`
- `stores.categoria` / `endereco` / `logo_url`
- `coupons.titulo` / `descricao_regras` / `desconto_percentual` / `data_validade` / `valor_original`
- `user_coupons.codigo_qr` / `data_resgate`
- Variáveis no código: `totalSaved`, `unreadCount`, `allStores`, `activeBannerIndex`

## Links
- [[Design System]]
- [[Preferências do Usuário]]
- [[00-HOME]]
