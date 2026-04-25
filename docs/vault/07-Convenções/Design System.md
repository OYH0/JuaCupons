---
tags: [design, ui, estilo]
updated: 2026-04-18
---

# Design System

## Paleta oficial

- **Primary teal**: `#0d9488` (teal-600)
- **Teal hover**: `#0f766e` (teal-700)
- **Teal light**: `#14b8a6` (teal-500)
- **Teal softer**: `#2dd4bf`, `#5eead4`
- **Teal bg soft**: `#f0fdfa`, `#ccfbf1`
- **App bg**: `#f8fafc` (slate-50)
- **Text dark**: `#0f172a` / `#111827` / `#1f2937`
- **Text muted**: `#64748b` / `#6b7280`
- **Border**: `#e2e8f0` / `#f1f5f9` / `#cbd5e1`
- **Error**: `#dc2626` / `#ef4444` / `#fecaca` / `#fee2e2`
- **Success**: `#16a34a` / `#22c55e`
- **Warning**: `#f59e0b` / `#fbbf24`
- **Premium/Gold**: `#fbbf24`

## Gradientes comuns

- Teal hero: `['#0d9488', '#14b8a6', '#2dd4bf']`
- Teal card: `['#047857', '#0d9488', '#14b8a6']`
- Savings card: `['#047857', '#0d9488', '#14b8a6']`

## Tipografia

Sem custom fonts definidas — usa o system default. Escala aproximada:

| Uso | Size | Weight |
| --- | ---- | ------ |
| Hero title | 38 | 900 |
| Section title | 22 | 900 |
| Card title | 16-18 | 700-800 |
| Body | 14 | 600 |
| Label | 12-13 | 700 |
| Caption | 11 | 800 (uppercase em badges) |

`letterSpacing: -0.3` a `-0.5` em títulos grandes. `letterSpacing: 0.3` a `0.5` em uppercase badges.

## Sombras

Padrão moderado:
```
shadowColor: '#000' ou '#0f172a'
shadowOffset: { width: 0, height: 2-6 }
shadowOpacity: 0.06-0.12
shadowRadius: 6-16
elevation: 2-8 (Android)
```

Botão flutuante (tab central): `shadowColor: '#14b8a6'`, `shadowOpacity: 0.3`.

## Border radius

- Cards: 18-28
- Pills: 16-20
- Avatar: 14-28 (quase sempre > 50% para circular)
- Ícone wrapper: 14
- Tab item: 16

## Componentes reutilizáveis

Ver [[03-Componentes/AnimatedHeaderLayout]], [[03-Componentes/ProfileHero]], [[03-Componentes/StoreListCard]].

## Decisões de design IMPORTANTES

- **Listas de lojas sem banner colorido** em `lojas.tsx` e `categorias.tsx`. Ver [[Preferências do Usuário]].
- **Telas secundárias do lojista** (criar-cupom, credenciamento, configurar-loja/local, notificações) ocupam tela inteira sem wrapper de card. Ver [[Preferências do Usuário]].
- **Home tem categorias grandes que se transformam em pill row** ao scrollar — animação de opacidade + escala. Ver [[Preferências do Usuário]].

## Ícones

`@expo/vector-icons/FontAwesome` é o padrão. `Ionicons` aparece em login/cadastro por motivos estéticos (setas).

## Links
- [[Padrões de Código]]
- [[Preferências do Usuário]]
- [[00-HOME]]
