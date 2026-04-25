---
tags: [telas, lojista]
updated: 2026-04-18
---

# Telas Lojista

Grupo [app/(lojista)/](../../../app/(lojista)/). Layout em [_layout.tsx](../../../app/(lojista)/_layout.tsx).

Tab bar custom com **botão central circular destacado** apontando para o scanner. Telas secundárias têm `href: null` e são acessadas via navegação direta.

## Dashboard — [index.tsx](../../../app/(lojista)/index.tsx)

Home do lojista.

Seções:
- Header com saudação e `status_verificacao` da loja
- Status card colorido por estado (pendente/em_análise/aprovada/rejeitada)
- Quick actions (Criar cupom, Credenciamento)
- Tabs: **Cupons ativos** / **Histórico de resgates**
  - Ativos: `coupons` gt data_validade + stats (título, desconto, validade)
  - Histórico: `user_coupons` status='resgatado' com profile do cliente (avatar + nome)

Hook: `useLojistaStore` + `useFocusEffect`.

## Scanner — [scanner.tsx](../../../app/(lojista)/scanner.tsx)

Leitor de QR code com `expo-camera` `CameraView`.

Fluxo:
1. `useCameraPermissions()` pede permissão
2. `onBarcodeScanned` dispara uma vez por QR (dedupe com `useRef` + cooldown de 30s)
3. Chama `supabase.rpc('redeem_user_coupon', { p_codigo_qr })`
4. Trata exceções por nome (`not_authenticated`, `coupon_not_found`, `coupon_already_used`, `coupon_expired`, `not_owner`)
5. Max 3 tentativas falhas → bloqueio visual

UI: câmera fullscreen com frame de guia overlay semitransparente.

Ver [[05-Features/Resgate de Cupom]].

## Criar Cupom — [criar-cupom.tsx](../../../app/(lojista)/criar-cupom.tsx)

Formulário multi-step:
- Título
- Descrição/regras
- `desconto_percentual` (slider ou input)
- `valor_original` (preço antes do desconto)
- `data_validade` — DateTimePicker (iOS inline, Android calendar)
- `is_premium` switch
- Banner upload (ImagePicker → `lib/imageUpload.ts` → bucket `coupon-banners`)

Queries: `stores` select (load) + `coupons` insert.

> **Memorizado**: tela ocupa tela inteira, sem wrapper de card. Preferência do usuário. Ver [[07-Convenções/Preferências do Usuário]].

## Credenciamento — [credenciamento.tsx](../../../app/(lojista)/credenciamento.tsx)

Upload de RG/CNH para verificação da conta.

- Status boxes coloridos por `status_verificacao` (pendente/em_análise/aprovada/rejeitada)
- Document picker → `lib/imageUpload.ts` → bucket `lojista-documentos`
- Após upload: update em `stores` `documento_url` + `status_verificacao='em_analise'`

## Configurar Loja — [configurar-loja.tsx](../../../app/(lojista)/configurar-loja.tsx)

Dados básicos: nome, CNPJ (com formatCNPJ), categoria (chips horizontais), logo circular e banner (upload).

Query: `stores` select + update. Buckets: `store-logos`, `store-banners`.

## Configurar Local — [configurar-local.tsx](../../../app/(lojista)/configurar-local.tsx)

MapView com marker arrastável + geocoding search.

- Preset pins com cores e ícones (armazenado em `pin_config jsonb`)
- Fields: latitude, longitude, endereco, pin_config
- Expo Location para geocoding reverso

## Profile Lojista — [profile.tsx](../../../app/(lojista)/profile.tsx)

Perfil + gerenciamento da loja.

- `useProfile` + `useLojistaStore`
- Status badge (aprovada/em_análise/rejeitada)
- Links para: configurar-loja, configurar-local, credenciamento, notificacoes
- Logout

## Notificações Lojista — [notificacoes.tsx](../../../app/(lojista)/notificacoes.tsx)

Feed de eventos:
- Resgates recentes (`user_coupons` status='resgatado' para cupons das lojas do lojista)
- Cupons expirando

## Links
- [[Cliente - Tabs]]
- [[Auth e Cadastro]]
- [[05-Features/Resgate de Cupom]]
- [[05-Features/Cadastro e Credenciamento]]
- [[07-Convenções/Preferências do Usuário]]
- [[00-HOME]]
