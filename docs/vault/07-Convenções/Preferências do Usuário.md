---
tags: [preferencias, convencoes, feedback]
updated: 2026-04-18
---

# Preferências do Usuário

Notas sincronizadas com a memória persistente (`memory/MEMORY.md`). Atualizar aqui **e** lá quando mudar.

## 1. Listas de lojas sem banner colorido

**Onde**: `app/(tabs)/lojas.tsx`, `app/(tabs)/categorias.tsx`.

**Regra**: **não** usar cover/banner colorido no topo dos cards dessas listas.

**Por quê**: o visual clean do [[03-Componentes/StoreListCard]] é o padrão preferido.

**Como aplicar**: ao propor mudanças nessas telas, manter o card simples (logo + nome + categoria badge + coupon count). Não introduzir LinearGradient de fundo ou banner_url no header do card.

Memória: `feedback_no_revert_store_list.md`.

## 2. Categorias dinâmicas + animação no home

**Onde**: `app/(tabs)/index.tsx`.

**Regra**: home exibe **top 4/5 categorias** em grid grande no topo; ao scrollar, elas se **transformam em pill row sticky**.

**Por quê**: animação já implementada e validada. Refatorações nessa área devem preservar o efeito.

**Como aplicar**:
- `useCategories()` retorna categorias ordenadas por count
- Slice top 4 (ou 5) vai para o grid e para o pill
- Transição de opacidade/scale/translateY no scroll entre `TRANSFORM_START=30` e `TRANSFORM_END=110`

Memória: `project_dynamic_categories.md`.

## 3. Telas secundárias do lojista sem wrapper de card

**Onde**:
- `app/(lojista)/criar-cupom.tsx`
- `app/(lojista)/credenciamento.tsx`
- `app/(lojista)/configurar-loja.tsx`
- `app/(lojista)/configurar-local.tsx`
- `app/(lojista)/notificacoes.tsx`

**Regra**: essas telas devem **ocupar a tela inteira** — sem wrapper arredondado de card central, sem padding exagerado.

**Por quê**: são telas de fluxo/edição — o chrome de "cartão" atrapalha.

**Como aplicar**:
- Usar `SafeAreaView` ou `View flex:1` direto
- **Não** envolver em [[03-Componentes/AnimatedHeaderLayout]] com bordas arredondadas
- Header teal pode existir, mas o body ocupa toda a largura

Memória: `feedback_flat_lojista_screens.md`.

## Dica para manter essas notas vivas

Sempre que o usuário corrigir uma abordagem ("não faça X", "sim, isso estava certo"), atualizar tanto esta nota quanto a memória persistente. O "porquê" é tão importante quanto a regra — ele permite julgar casos de borda.

## Links
- [[Design System]]
- [[Padrões de Código]]
- [[00-HOME]]
