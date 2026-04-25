---
tags: [meta]
updated: 2026-04-18
---

# Vault JuaCupons — Segundo Cérebro

Abra esta pasta (`docs/vault/`) como **vault no Obsidian**: _File → Open Vault → Open folder as vault_.

## Começar por
[[00-HOME]]

## Organização

```
docs/vault/
├── 00-HOME.md                ← índice principal (MOC)
├── 00-Arquitetura/           ← visão geral, pastas, rotas, auth
├── 01-Database/              ← schema, tabelas, RLS, functions, RPCs, storage, migrations
├── 02-Telas/                 ← cliente, lojista, auth, loja pública
├── 03-Componentes/           ← reutilizáveis
├── 04-Hooks-Lib/             ← hooks + utilitários + clientes
├── 05-Features/              ← visão funcional (transversal às telas)
├── 06-Admin-Panel/           ← painel web
└── 07-Convenções/            ← design system, padrões, preferências
```

## Convenções

- **Links entre notas**: `[[pasta/Nome]]` (wikilink Obsidian)
- **Links para código**: markdown relativo (`[filename.ts](../../src/filename.ts)`) — clicáveis na IDE
- Frontmatter com `tags` + `updated`
- Preferir listas e tabelas a parágrafos longos

## Manutenção

- Após mudanças no código que alterem decisões de arquitetura, RLS, schema ou feature, atualizar a nota correspondente e incrementar `updated:`.
- Adicionar nova tela/feature → criar nova nota + registrar no [[00-HOME]].
- Nova preferência do usuário → atualizar [[07-Convenções/Preferências do Usuário]] **e** `memory/MEMORY.md` (auto-memory do Claude).

## Para o Claude

Esta vault existe para servir de **contexto denso e navegável** em sessões futuras. Ao começar uma tarefa:

1. Abrir [[00-HOME]] e ir para o tópico relevante
2. Complementar com leitura direta do código quando precisar de detalhe
3. Após mudanças significativas, atualizar as notas afetadas antes de encerrar
