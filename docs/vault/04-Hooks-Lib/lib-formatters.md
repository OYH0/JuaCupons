---
tags: [lib, formatters, validacao]
updated: 2026-04-18
---

# `lib/formatters.ts`

Arquivo: [lib/formatters.ts](../../../lib/formatters.ts).

## Exports

### `formatCPF(v: string): string`

Formata progressivamente para `000.000.000-00`. Remove não-dígitos primeiro.

```
'12345678900' → '123.456.789-00'
'1234'        → '123.4'
```

### `formatCNPJ(v: string): string`

Formata para `00.000.000/0000-00`. Remove não-dígitos primeiro.

```
'12345678000190' → '12.345.678/0001-90'
```

## Uso típico (input progressivo)

```tsx
<TextInput
  value={cpf}
  onChangeText={(v) => setCpf(formatCPF(v))}
  keyboardType="numeric"
/>
```

## Usado em

- [[02-Telas/Auth e Cadastro#Cadastro]] — CPF + CNPJ
- [[02-Telas/Lojista#Configurar Loja]] — CNPJ
- [[02-Telas/Lojista#Credenciamento]] — CNPJ
- [[02-Telas/Auth e Cadastro#Editar Perfil]] — read-only

## Nota

A validação **matemática** de CPF/CNPJ (dígitos verificadores) está inline no cadastro, não neste arquivo. Se for extraída, considerar `validarCPF.ts` separado.

## Links
- [[00-HOME]]
