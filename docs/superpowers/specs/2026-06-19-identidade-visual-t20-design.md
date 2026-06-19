# Identidade Visual T20 — Design (Ciclo 1)

**Data:** 2026-06-19
**Status:** Aprovado (aguardando revisão final do spec)
**Branch:** controle-batalha-t20 (continua sem merge)

## Contexto

O MVP do controle de batalha T20 funciona (Tasks 1–17). Feedback de uso na
mesa: botões e campos pequenos demais, e o app não tem a cara dos livros de
Tormenta 20. Este é o **Ciclo 1** de uma nova rodada de 3 ciclos:

1. **Identidade visual T20** (ESTE) — tema dos livros + controles maiores.
2. Bestiário pré-configurado (extração dos PDFs core + Coração de Rubi).
3. Gerador de ameaças por ND (portar threatGenerator do projeto antigo).

O Ciclo 1 vem primeiro porque define o design system que os ciclos 2 e 3
herdam.

## Princípio

Mudança **puramente apresentacional**. Nenhuma regra de combate, store, DB ou
fluxo muda. Os 39 testes existentes seguem verdes. A lógica continua nas
funções puras já testadas.

## Direção visual (aprovada)

- **Tema único rubi-escuro** (fixo, não segue light/dark do SO — look de marca).
- Fundo escuro quente; superfícies de card escuras; vermelho **rubi** como cor
  primária; **ouro** como acento.
- **Combatente ativo**: borda dourada + leve glow (já existe `.card-ativo`,
  reestilizado).
- Títulos/nomes em **serifada de display** (Cinzel) lembrando o logo do T20.
- **Stat-block estilo livro**: labels em versalete (`init`, `defesa`, `pontos
  de vida`, `ataques`).
- **Controles grandes**: botões/inputs ~44px de altura (hoje ~28px).
- **Barra de PV** no card (hoje só há texto `atual/max`).

## Arquitetura

Camada de tema separada da lógica. Três frentes:

### 1. Tokens de tema — `src/index.css`

Substituir a paleta scaffold (roxo/claro, auto light-dark) por tokens T20 em
`:root`. Remover o bloco `@media (prefers-color-scheme: dark)` e o
`color-scheme: light dark` (tema único). Remover a regra `#root` scaffold
remanescente que ainda centraliza/limita largura — já tratada parcialmente,
confirmar que `#root` fica full-bleed.

Tokens (nomes finais no plano; valores aproximados aqui):

```
--cor-fundo: #17100e;          /* fundo da janela */
--cor-superficie: #1c1513;     /* cards normais */
--cor-superficie-2: #211513;   /* card ativo / destaque */
--cor-borda: #4a2a2a;
--cor-borda-forte: #7a2a2a;
--rubi: #b3122e;               /* primário */
--rubi-escuro: #5e1414;        /* dano / fills escuros */
--ouro: #e7c45a;              /* acento / ativo / labels */
--verde: #1d5b3a;             /* cura */
--cor-texto: #e8ddd2;
--cor-texto-suave: #c9b8a8;
--cor-perigo: #e24b4a;        /* inconsciente */
--tam-controle: 44px;         /* altura padrão de botão/input */
--fonte-display: "Cinzel", Georgia, serif;
--fonte-corpo: system-ui, "Segoe UI", Roboto, sans-serif;
--raio: 8px;
--raio-card: 10px;
```

### 2. Fonte de display — empacotada local

- Adicionar `Cinzel` (OFL, pesos 500 e 700) como `woff2` em
  `src/assets/fonts/`.
- `@font-face` em `src/index.css` apontando para os arquivos locais (sem CDN —
  funciona offline no desktop).

### 3. Estilos de componente — `src/App.css`

Reescrever cobrindo **todas as telas** com os tokens acima:

- Layout 2 painéis (`.app`, `.painel-esq`, `.painel-dir`) — manter grid,
  aplicar fundo/bordas do tema.
- `.tracker-head` (Rodada serifada + ouro), `.turn-ctl` (botões grandes;
  `Próximo` em rubi com borda ouro).
- `.card` / `.card-ativo` (borda ouro + glow), `.card-head` (nome serifado).
- `.pv-row`, **barra de PV** (`.pv-bar` / `.pv-bar-fill`), botões `−` (rubi) e
  `+` (verde) ~44px, input de valor ~44px.
- `.cond-row` / tags de condição (fill âmbar-escuro, borda ouro) + botão
  `+ condição`.
- `.ataques` (linha de referência, label em versalete).
- `.stat-label` (versalete, cor ouro) para init/defesa/PV.
- `.tabs` (aba ativa destacada), `.builder` / `.bestiary` forms — inputs e
  `label`s grandes, estilo livro.
- `.empty` (estado vazio) no tom do tema.

## Mudanças de JSX (mínimas, sem alterar comportamento)

- **`src/ui/CombatantCard.tsx`**:
  - Adicionar barra de PV usando helper puro novo `pvPercent(atual, max)`.
  - Trocar/adicionar classes: `.stat-label` nos labels, garantir `.pv-bar`.
  - Sem mudança de props, callbacks ou lógica.
- **`src/domain/ui.ts`** (novo, função pura testável):
  - `pvPercent(atual: number, max: number): number` → 0–100, clamp, trata
    `max <= 0` (retorna 0). Único acréscimo testado do ciclo.
- **`src/ui/EncounterBuilder.tsx`, `src/ui/Bestiary.tsx`, `src/ui/Tracker.tsx`,
  `src/App.tsx`**: apenas classes/estrutura de marcação para estilo (sem mexer
  em estado, efeitos ou handlers). Manter `aria-label`s existentes (testes
  dependem deles).

## Dados / erros

Nada muda. Sem novas chamadas de DB, store ou IO.

## Testes

- **Suite existente (39):** deve continuar 100% verde. Os testes de UI usam
  `getByText`/`getByLabelText` em textos e `aria-label`s — **não alterar esses
  textos/labels**; só adicionar classes e elementos visuais.
- **Novo:** `src/domain/ui.test.ts` para `pvPercent` (casos: meio, cheio,
  zero, acima do max trava em 100, `max <= 0` → 0).
- **Visual:** verificação manual no app real (parte do e2e geral), fora deste
  ciclo automatizado.

## Fora de escopo (Ciclo 1)

- Bestiário pré-configurado (Ciclo 2).
- Gerador de ameaças por ND (Ciclo 3).
- Qualquer mudança de regra, persistência ou fluxo de combate.
- Ícones custom / ilustrações dos livros (só tipografia + paleta neste ciclo).
