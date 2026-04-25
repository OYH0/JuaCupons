---
tags: [feature, cupom, resgate, qr]
updated: 2026-04-18
---

# Resgate de Cupom

Dois passos distintos. **Não confundir**.

## Passo 1: Cliente adiciona à carteira

- Cliente no app → tela de loja ou banner da home → botão **Resgatar**
- `lib/redeemCoupon.ts` (ver [[04-Hooks-Lib/lib-redeemCoupon]]):
  1. Verifica sessão
  2. Dedupe check (`UNIQUE (id_usuario, id_cupom)` no banco como segurança)
  3. `INSERT user_coupons (id_usuario, id_cupom, status='disponivel')` — `codigo_qr` gerado via default
  4. Alert "Cupom Resgatado! 🎉"
- Cupom vai para a **carteira** (`/(tabs)/wallet`)

## Passo 2: Lojista valida no balcão

- Lojista abre [app/(lojista)/scanner.tsx](../../../app/(lojista)/scanner.tsx)
- Cliente mostra QR code da carteira (modal com `react-native-qrcode-svg`)
- Scanner lê → chama RPC atômica `redeem_user_coupon(p_codigo_qr)` (ver [[01-Database/RPCs#redeem_user_coupon]])
- RPC valida:
  - QR existe (SELECT FOR UPDATE)
  - status = `disponivel`
  - data_validade > now() (senão marca como `expirado`)
  - lojista é dono da loja do cupom
- Sucesso → UPDATE status = `resgatado`, data_resgate = now(). Retorna `(user_coupon_id, coupon_title, customer_name)`.

## Tratamento de erros (scanner)

| RAISE | UI |
| ----- | -- |
| `not_authenticated` | Alert pede login |
| `coupon_not_found` | Alert "QR inválido" |
| `coupon_already_used` | Alert "Já resgatado" |
| `coupon_expired` | Alert "Expirado" (também marca no banco) |
| `not_owner` | Alert "Cupom não é da sua loja" |

## Garantias de concorrência

- **SELECT FOR UPDATE** dentro da RPC → evita dupla-validação se duas câmeras scanearem ao mesmo tempo
- UNIQUE `(id_usuario, id_cupom)` garante que cliente não resgata 2x o mesmo cupom

## Economias registradas

Ao resgatar com sucesso, o cupom + seu `valor_original` e `desconto_percentual` contribuem para o cálculo de "Total Economizado" na home do cliente (ver [[05-Features/Total Economizado]]).

## Links
- [[Carteira e QR]]
- [[Total Economizado]]
- [[01-Database/RPCs#redeem_user_coupon]]
- [[04-Hooks-Lib/lib-redeemCoupon]]
- [[02-Telas/Lojista#Scanner]]
- [[00-HOME]]
