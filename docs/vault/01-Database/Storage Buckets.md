---
tags: [database, storage]
updated: 2026-04-18
---

# Storage Buckets (Supabase Storage)

## Buckets atuais

| Bucket | Público | Criado em | Usado para |
| ------ | ------- | --------- | ---------- |
| `lojista-documentos` | ✅ (forçado em `20260407`) | `20260404` | RG/CNH/doc de credenciamento |
| `store-logos` | ✅ | `20260411155000` | Logo da loja |
| `store-banners` | ✅ | `20260418000000` | Banner do cabeçalho da loja |
| `coupon-banners` | ✅ | `20260420000000` | Banner do cupom de destaque |

## Policies (resumo — padrão)

Para cada bucket:

```sql
-- SELECT: qualquer um
CREATE POLICY "Anyone can view <bucket>" ON storage.objects
  FOR SELECT TO public USING (bucket_id = '<bucket>');

-- INSERT: lojista ou master
CREATE POLICY "Lojistas can upload <bucket>" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (
    bucket_id = '<bucket>' AND
    (auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'lojista')
     OR auth.uid() IN (SELECT id FROM profiles WHERE tipo_usuario = 'master'))
  );

-- UPDATE: idem
```

## Upload via app

Todas as telas usam `lib/imageUpload.ts` (ver [[04-Hooks-Lib/lib-imageUpload]]).

Limites:
- Max 5 MB
- Extensões: `jpg`, `jpeg`, `png`, `webp`, `heic`
- Estratégia: `FileSystem.readAsStringAsync(uri, {encoding: 'base64'})` → `decode(base64)` ArrayBuffer → `.upload({upsert: false})`
- Caminho convencional: `<userId>/<filename>` — exemplo em `configurar-loja.tsx`: `${userId}/logo-${Date.now()}`

## Acesso público

Bucket público significa: qualquer URL `https://<supabase>/storage/v1/object/public/<bucket>/<path>` é acessível **sem token**. As RLS de `storage.objects` só controlam **escrita**.

⚠️ `lojista-documentos` é público. Se um dia houver docs sensíveis (RG com dados pessoais), revisar e mover para privado + signed URLs.

## Links
- [[RLS e Policies]]
- [[04-Hooks-Lib/lib-imageUpload]]
- [[05-Features/Cadastro e Credenciamento]]
- [[00-HOME]]
