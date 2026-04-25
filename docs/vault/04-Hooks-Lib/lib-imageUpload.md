---
tags: [lib, storage, upload]
updated: 2026-04-18
---

# `lib/imageUpload.ts`

Arquivo: [lib/imageUpload.ts](../../../lib/imageUpload.ts).

## Assinatura

```ts
async function uploadImage({
  uri: string,      // uri local do expo-image-picker
  bucket: string,   // ex: 'store-logos', 'coupon-banners'
  path: string,     // sem extensão
}): Promise<string>  // publicUrl
```

## Constantes

- `MAX_BYTES = 5 * 1024 * 1024` (5 MB)
- `ALLOWED_EXT = ['jpg', 'jpeg', 'png', 'webp', 'heic']`

## Fluxo

1. `extFromUri(uri)` extrai extensão da URI → valida contra ALLOWED_EXT
2. `FileSystem.getInfoAsync(uri)` — verifica existência + size
3. Se `size > MAX_BYTES` → throw
4. `FileSystem.readAsStringAsync(uri, { encoding: 'base64' })`
5. `decode(base64)` → ArrayBuffer (via `base64-arraybuffer`)
6. `supabase.storage.from(bucket).upload(\`${path}.${ext}\`, buffer, { contentType, upsert: false })`
7. `.getPublicUrl(data.path)` → retorna `publicUrl`

## Import importante

```ts
import * as FileSystem from 'expo-file-system/legacy';
```

**Legacy intencional** — a API nova do expo-file-system 19 mudou e o projeto usa o alias `legacy`.

## Convenção de path

Padrão usado: `<userId>/<tipo>-<timestamp>`. Exemplo:
- `configurar-loja.tsx`: `${session.user.id}/logo-${Date.now()}`
- `credenciamento.tsx`: `${session.user.id}/doc-${Date.now()}`
- `criar-cupom.tsx`: `${session.user.id}/cupom-${Date.now()}`

## Usado em

- [[02-Telas/Lojista#Configurar Loja]] — logo + banner da loja
- [[02-Telas/Lojista#Criar Cupom]] — banner do cupom
- [[02-Telas/Lojista#Credenciamento]] — documento RG/CNH

## Links
- [[01-Database/Storage Buckets]]
- [[05-Features/Cadastro e Credenciamento]]
- [[00-HOME]]
