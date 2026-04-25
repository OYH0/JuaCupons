---
tags: [feature, notificacoes]
updated: 2026-04-18
---

# Notificações

Há **duas telas separadas** — uma para cliente, outra para lojista. E **uma tabela** genérica (`push_broadcasts`) que ainda não é consumida pelo app mobile de forma visível.

## Cliente — [app/notificacoes.tsx](../../../app/notificacoes.tsx)

Feed do cliente:
- **Cupons expirando em 3 dias** — `coupons` gte now lte +3d
- **Novos cupons** — últimos X dias

No home (badge do sino), `unreadCount` = count de cupons expirando nas próximas 72h.

UI: header teal, cards com ícone + cor por tipo, empty state com `bell-slash`.

## Lojista — [app/(lojista)/notificacoes.tsx](../../../app/(lojista)/notificacoes.tsx)

Feed do lojista:
- **Resgates recentes** — `user_coupons` status=`resgatado` dos cupons das lojas do lojista
- **Cupons expirando** ou **baixo estoque**

## `push_broadcasts` (tabela)

Criada pela migration `20260408040000` para avisos globais do admin. RLS permite qualquer um ler broadcasts ativos. **Ainda não há UI consumindo** no app mobile — potencial roadmap.

## `audit_logs` (tabela)

Não é notificação do usuário — é **trilha de auditoria interna** visível só para admin. Ver [[01-Database/Functions e Triggers#Triggers de auditoria]].

## Push notifications real

**Não implementado** — não há integração com `expo-notifications` ou FCM/APNs. Todas as "notificações" são queries sob demanda.

## Links
- [[02-Telas/Cliente - Tabs#Home]]
- [[02-Telas/Lojista#Notificações Lojista]]
- [[01-Database/Tabelas]]
- [[00-HOME]]
