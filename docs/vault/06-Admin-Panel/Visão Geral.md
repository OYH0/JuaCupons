---
tags: [admin-panel, overview]
updated: 2026-04-18
---

# Admin Panel — Visão Geral

Workspace separado em [admin-panel/](../../../admin-panel/). Vite + React + TypeScript.

## Stack

- Vite + React 18 + TS
- Mesmo cliente `@supabase/supabase-js` (em [admin-panel/src/lib/supabase.ts](../../../admin-panel/src/lib/supabase.ts))
- Tailwind ou CSS modules (verificar — não inspecionei a fundo)

## Páginas

| Arquivo | Papel |
| ------- | ----- |
| `App.tsx` | Router + auth gate (só admin/master entra) |
| `pages/Login.tsx` | Form de login |
| `pages/Dashboard.tsx` | Métricas via RPC `get_admin_metrics` + audit logs recentes |
| `pages/Stores.tsx` | Moderação de lojas: listar, filtrar, aprovar/rejeitar `status_verificacao` |
| `pages/Users.tsx` | Listar usuários, filtros, possível soft delete |
| `pages/Coupons.tsx` | Grid de cupons com search, delete button, badge de expiração |
| `pages/Settings.tsx` | Configurações globais (maintenance_mode etc.) |
| `layouts/AdminLayout.tsx` | Sidebar menu + header + `<Outlet/>` |

## Auth gate

Ao carregar, consulta `profiles.tipo_usuario` do usuário logado → se não for `admin` nem `master`, bloqueia acesso.

## RPCs e tabelas usadas

- RPC `get_admin_metrics` — cards do dashboard
- `audit_logs` select
- `stores` select/update (aprovar/rejeitar)
- `coupons` select/delete
- `profiles` select (listar usuários)
- `global_settings` upsert (Settings)

## Observação

Não há integração push ou email — aprovações/rejeições apenas mudam `status_verificacao`. Notificar o lojista seria um roadmap.

## Links
- [[00-Arquitetura/Visão Geral]]
- [[01-Database/RPCs]]
- [[01-Database/RLS e Policies]]
- [[00-HOME]]
