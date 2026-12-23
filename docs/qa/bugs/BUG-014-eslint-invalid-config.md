# BUG-014 — Configuração inválida do ESLint impede o lint

|                    |                                         |
| ------------------ | --------------------------------------- |
| **ID**             | BUG-014                                 |
| **Módulo**         | Tooling — `.eslintrc.json`              |
| **Severidade**     | Média                                   |
| **Prioridade**     | Alta                                    |
| **Status**         | 🟢 Corrigido                            |
| **Encontrado em**  | —                                       |
| **Encontrado por** | Execução de `npm run lint` (2026-12-23) |

---

## Descrição

O ESLint não consegue carregar o `.eslintrc.json` e encerra antes de analisar qualquer arquivo. A regra `no-underscore-dangle` recebe opções que ela não reconhece (`argsIgnorePattern`, `varsIgnorePattern` e `properties`), e o validador de configuração do ESLint rejeita a regra inteira.

Com isso, `npm run lint`, `npm run lint:fix` e `npm run check` falham sempre. Nenhum problema de lint é detectado no projeto desde que a regra foi adicionada (commit `8787e6c`, 2026-06-25).

---

## Passos para reproduzir

1. Instalar as dependências: `npm install`
2. Executar `npm run lint`

Ambiente: ESLint 8.57.1, Node 26.15.1.

---

## Resultado esperado

- O ESLint carrega a configuração e analisa os arquivos do projeto
- Os erros de lint, se existirem, são listados por arquivo

## Resultado atual

- O ESLint encerra com erro de configuração, sem analisar nenhum arquivo:

```text
Oops! Something went wrong! :(

ESLint: 8.57.1

Error: .eslintrc.json:
	Configuration for rule "no-underscore-dangle" is invalid:
	Value {"allow":["_id"],"argsIgnorePattern":"^_","varsIgnorePattern":"^_","properties":"always", ...} should NOT have additional properties.
```

---

## Causa raiz

A regra `no-underscore-dangle` aceita apenas opções como `allow`, `allowAfterThis`, `allowAfterSuper`, `allowAfterThisConstructor`, `enforceInMethodNames`, `enforceInClassFields`, `allowFunctionParams`, `allowInArrayDestructuring` e `allowInObjectDestructuring`. As outras três chaves configuradas não existem nessa regra:

```json
// .eslintrc.json
"no-underscore-dangle": [
  "error",
  {
    "allow": ["_id"],
    "argsIgnorePattern": "^_", // ❌ opção de @typescript-eslint/no-unused-vars
    "varsIgnorePattern": "^_", // ❌ opção de @typescript-eslint/no-unused-vars
    "properties": "always"     // ❌ opção de camelcase, não desta regra
  }
]
```

A intenção era permitir `_id` e variáveis ou argumentos não usados com prefixo `_`. A segunda parte pertence à regra `@typescript-eslint/no-unused-vars`, que hoje está configurada só com `2`, sem opções.

---

## Impacto

- `npm run lint`, `npm run lint:fix` e `npm run check` não funcionam
- Erros de lint e de tipo (regras `recommended-requiring-type-checking`) não são detectados desde junho de 2026
- Quando a configuração for corrigida, o ESLint pode reportar erros acumulados no código existente

---

## Sugestão de correção

Manter em `no-underscore-dangle` apenas o `allow` e mover os padrões de `_` para `@typescript-eslint/no-unused-vars`:

```json
"@typescript-eslint/no-unused-vars": [
  "error",
  {
    "argsIgnorePattern": "^_",
    "varsIgnorePattern": "^_"
  }
],
"no-underscore-dangle": [
  "error",
  {
    "allow": ["_id"] // ✅ apenas opções válidas
  }
]
```

Depois, executar `npm run lint` e corrigir os erros reportados em commits separados (ou em um PR seguinte, se forem muitos).
