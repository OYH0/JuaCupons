---
tags: [feature, carteira, qr, cliente]
updated: 2026-04-18
---

# Carteira e QR Code

[app/(tabs)/wallet.tsx](../../../app/(tabs)/wallet.tsx).

## Papel

Tela onde o cliente vê os cupons que resgatou (`user_coupons`), mostra o QR no balcão e acompanha o status.

## Estrutura

### Abas internas

- **Disponível** — `user_coupons.status = 'disponivel'`
- **Resgatado** — `user_coupons.status IN ('resgatado', 'expirado')` (histórico)

### Query base

```ts
supabase.from('user_coupons')
  .select('id, codigo_qr, status, data_resgate, coupons (id, titulo, desconto_percentual, data_validade, valor_original, stores (nome, logo_url))')
  .eq('id_usuario', session.user.id)
```

### Realtime

Canal postgres_changes em `user_coupons` filtrando por `id_usuario`:
- `UPDATE` dispara refetch (quando lojista resgata → muda para `resgatado`)
- `INSERT` também (cupom recém adicionado)

### Modal de QR

Ao tocar num card disponível:
- Modal com QRCode (`react-native-qrcode-svg`) tamanho ~240
- Timer countdown visual (visual apenas — o QR não expira por tempo)
- Instruções "Mostre ao lojista"

### useFocusEffect

Refetch ao voltar pra tela (caso venha de outra com mutação).

## Visual

Cards "bilhete" com **borda pontilhada** e chanfro lateral simulando ticket perfurado.

## Links
- [[Resgate de Cupom]]
- [[02-Telas/Cliente - Tabs#Wallet]]
- [[00-HOME]]
