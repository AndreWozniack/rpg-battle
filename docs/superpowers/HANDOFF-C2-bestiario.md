# Handoff — Ciclo 2: Bestiário pré-configurado (extração dos PDFs)

Documento para outro agente continuar o projeto. Auto-contido.

## STATUS (atualizado) — onde paramos

- **C2 bestiário FEITO** pelo usuário (busca, badge "padrão", clonar ameaça) + **sidebar layout**. Commit `2c1e385` (inclui fix de 2 testes do Montar: empty-state "Nenhuma ameaça encontrada" + `aria-label="Buscar ameaça"` no input — o teste antigo commitado estava inconsistente com o componente novo).
- **Tailwind v4 FUNDAÇÃO FEITA.** Commit `9429f1f`: `tailwindcss` + `@tailwindcss/vite` instalados, plugin em `vite.config.ts`, `src/index.css` agora é `@import "tailwindcss"` + `@theme` com os tokens T20 (cores rubi/ouro/superfícies, `--font-display` Cinzel) **e** os tokens legados `--rubi`/`--cor-*` mantidos em `:root` porque `src/App.css` (ainda existe, ~676 linhas) depende deles durante a migração.
- **Estado:** 70/70 testes verdes, `tsc` limpo, `npm run build` OK. Branch `controle-batalha-t20` (ahead da origin). Nada na `main`.
- **FALTA do big-bang Tailwind:** (1) biblioteca de componentes em `src/ui/components/` — `Button` (variantes rubi/ouro/perigo/ghost, h-11=44px), `Input`/`NumberInput`/`Textarea`/`Field` (label versalete), `Card` (+`ativo`), `Modal`, `Badge`/`CondTag`, `PvBar`, `StatLabel`; (2) reescrever telas (Sidebar, Cadastros, Montar, Iniciativa, Board, App shell) usando os componentes + utilities Tailwind; (3) **deletar `src/App.css` e os tokens legados de `index.css`** só no fim, quando nenhuma tela depender mais deles; (4) `npx tsc --noEmit && npx vitest run && npm run build` verde.
- **Regra de ouro da migração:** NÃO mexer em textos visíveis nem em `aria-label` (os smoke tests dependem deles). Trocar só estilo/estrutura. Evitar colisão de `getByText`/`getByRole` (placeholder NÃO conta como accessible name — use `aria-label`).
- **Cuidado com o hook RTK:** ele cacheia/devolve saída velha de `npx vitest`/`git`. Para diagnóstico confiável rode o binário direto: `./node_modules/.bin/vitest run --no-color`. (Foi o que mascarou um falso "passou" durante esta sessão.)

---


## Estado atual do projeto

- **Repo:** `/Users/andrewozniack/rpg` · **branch:** `controle-batalha-t20` (NÃO mergeada na `main` ainda, a pedido do usuário). Trabalhe nessa branch, no repo real (sem worktree — worktree quebrou duas vezes neste projeto, evite).
- **Stack:** Tauri 2 + React + TypeScript + Vite · SQLite via `tauri-plugin-sql` · Zustand · Vitest + Testing Library.
- **C1 (walking skeleton) ENTREGUE:** fluxo inteiro do app do mestre funcionando — fases `cadastros → montar → iniciativa → board`. 57 testes verdes, `tsc` limpo, `npm run build` OK. Último commit: `20997fc`.
- **Comunicação com o usuário:** ele usa modo "caveman" (respostas curtas). Código/commits/docs em português normal.
- **Regra de rolagem:** app só rola **iniciativa** (opcional, d20+Des); ataque/dano são dados físicos.

### O que o C1 já deixou pronto e REUTILIZÁVEL para o C2

O modelo de dados de ameaça **já é rico** — o C2 não precisa mexer em tipos/DB, só popular e adicionar busca/clone:

- `src/domain/types.ts` — `Monster` já tem: `id, nome, pv_max, defesa, init_bonus, pm_max?, ataques: {nome,texto}[], notas?, nd?, tipo?, tamanho?, deslocamento?, fort?, ref?, von?, imunidades?, resistencias?, pericias?, habilidades: {nome,texto}[], origem_padrao?`.
- `src/db/client.ts` — tabela `monsters` com coluna `ficha TEXT` (JSON com os campos ricos). `getDb()` roda um **seed idempotente** (`ON CONFLICT DO NOTHING`) lendo de `AMEACAS_PADRAO`.
- `src/db/seed.ts` — `AMEACAS_PADRAO: Monster[]` (hoje só 3: Goblin, Lobo, Esqueleto, todos `origem_padrao: true`). **É aqui que entram os monstros extraídos.**
- `src/db/mappers.ts` — `monsterToRow`/`rowToMonster` já serializam os campos ricos na coluna `ficha`. Round-trip testado em `src/db/mappers.test.ts`.
- `src/db/bestiary.ts` — `listMonsters`/`upsertMonster`/`deleteMonster`.
- `src/ui/Cadastros.tsx` — lista ameaças e tem `AmeacaForm` (modal) com campos nome/PV/Defesa/Des/ND/tipo/deslocamento/ataques(textarea "Nome: texto" por linha)/habilidades. **Reaproveite `AmeacaForm` para o "clonar como template".**
- `src/ui/Montar.tsx` — lista ameaças para seleção na batalha.

### PDFs de origem (já no disco)

- Core: `/Users/andrewozniack/Documents/RPG/Tormenta20 — Edição Jogo do Ano.pdf` (~862 pág.). O capítulo **"Ameaças"** é o bestiário mestre — você precisa localizar o intervalo de páginas dele (explore o sumário).
- Campanha: `/Users/andrewozniack/Documents/RPG/Tormenta20 — Jornada Heroica — Coração de Rubi (Edição Jogo do Ano).pdf` (~130 pág. por pypdf). Tem ameaças próprias (ex.: Arquemis-B, Hashmalan) — geralmente no fim.
- **Extração:** `python3 -c "import pypdf"` funciona. `r.pages[i].extract_text()` retorna texto, mas **sujo** (ex.: `InIcIatIva +33`, espaçamento irregular, caixa trocada). Stat blocks são parseáveis com regex/heurística, mas exigem normalização + revisão. Formato típico de um bloco T20:
  ```
  NOME
  Tipo Tamanho
  Iniciativa +X, Percepção +Y
  Defesa N, Fort +A, Ref +B, Von +C, [imunidade ...]
  Pontos de Vida N
  Deslocamento 9m (6q)[, voo 18m]
  [Habilidade (ação)] texto...
  Ataques / Corpo a corpo: Arma +X, dano YdZ+W
  ```

## Perguntas de brainstorm a resolver ANTES de escrever o plano

Use a skill `superpowers:brainstorming` (uma pergunta por vez, multiple-choice). Cada pergunta abaixo já vem com a recomendação para acelerar:

1. **Escopo da primeira leva de extração.**
   - (a) Conjunto curado dos ~20–30 monstros mais usados do core + as ameaças da campanha Coração de Rubi. **[RECOMENDADO]** — entrega útil rápido, revisável.
   - (b) Capítulo Ameaças inteiro do core (centenas) + campanha — cobertura máxima, esforço/revisão grande.
   - (c) Só Coração de Rubi primeiro.
   - *Por quê importa:* extração de centenas de blocos sujos = muito tempo de revisão. Comece curado, expanda em C2.1 depois.

2. **Método de extração.**
   - (a) **Semi-automatizado [RECOMENDADO]:** script Python (pypdf) despeja o texto do intervalo de páginas; o agente estrutura os blocos em dados (JSON), aceitando imperfeições (usuário corrige na UI do app, que já permite editar).
   - (b) Parser automático completo (regex robusto) — frágil com o texto sujo.
   - (c) Transcrição manual — inviável em escala.

3. **Formato de armazenamento do seed.**
   - (a) **Arquivo JSON [RECOMENDADO]:** `src/db/ameacas-padrao.json` importado por `seed.ts` (vai ser grande; JSON é melhor que TS gigante). Mantém `origem_padrao: true`.
   - (b) Continuar como array TS em `seed.ts` (ok se for conjunto pequeno).

4. **Busca de templates — onde e como.**
   - (a) **Barra de busca na lista de Ameaças em `Cadastros` e em `Montar` [RECOMENDADO]**, filtrando por nome (e opcionalmente tipo/ND). Função de filtro **pura e testável** em `domain/`.
   - (b) Só em Montar.

5. **Clonar + editar template.**
   - (a) **"Usar como base" [RECOMENDADO]:** abre o `AmeacaForm` pré-preenchido com os stats do template, gera **novo `id`** e `origem_padrao: false` ao salvar (não altera o padrão). Permite renomear/ajustar stats.
   - (b) Editar o padrão direto (não recomendado — perde o original).

6. **Distinção visual padrão vs custom.**
   - (a) **Badge "padrão" nos templates [RECOMENDADO]** (via `origem_padrao`); custom sem badge. Talvez bloquear exclusão dos padrão.

7. **Re-seed / versão.** Como lidar quando a lista de padrão crescer entre versões do app (DB do usuário já existe)?
   - (a) **Seed idempotente por `id` [RECOMENDADO]** (já é o comportamento: `ON CONFLICT DO NOTHING` insere só os novos). Mantém.

## Como o plano deve ser escrito

Siga as skills do projeto na ordem: `superpowers:brainstorming` → `superpowers:writing-plans` → `superpowers:subagent-driven-development`.

- **Spec** em `docs/superpowers/specs/AAAA-MM-DD-bestiario-c2-design.md` (leia antes a spec do C1: `docs/superpowers/specs/2026-06-19-mestre-batalha-skeleton-design.md`).
- **Plano** em `docs/superpowers/plans/AAAA-MM-DD-bestiario-c2.md`, formato writing-plans: cabeçalho obrigatório (Goal/Architecture/Tech Stack), mapa de File Structure, tasks **bite-sized TDD** (escrever teste que falha → rodar e ver falhar → implementar → ver passar → commit), **código exato em cada passo (zero placeholders)**, e seção de self-review no fim.
- **TDD:** funções puras com teste primeiro (filtro de busca; qualquer normalizador de parsing). UI com smoke test (Testing Library). Mappers já cobrem round-trip — não duplicar.
- **Reaproveite** tudo da seção "reutilizável" acima. NÃO recrie tipos nem schema — eles já suportam ameaça rica.
- **Cuidado conhecido (Testing Library):** `getByText`/`getByLabelText` quebram se o regex casar com 2+ elementos. A lista `CONDICOES_T20` contém "Inconsciente" — evite `<option>`/textos que colidam com badges. Use `aria-label`s distintos nos forms.
- **Verificação por task:** `npx tsc --noEmit && npx vitest run`. Build de produção (`npm run build`) só no final.
- **Hook RTK:** há um hook global que reescreve comandos de shell e às vezes devolve saída velha/cacheada. Se a saída do vitest/git parecer errada (ex.: `PASS (0)`), rode de novo ou prefixe com `rtk proxy <cmd>`.

### Esqueleto sugerido de tasks do plano C2 (ajustar no brainstorm)

1. Script de extração `scripts/extrair-ameacas.py` (pypdf) — recebe intervalo de páginas, despeja texto cru (e/ou um JSON semi-estruturado) para revisão. *(Não versionar PDFs.)*
2. Produzir `src/db/ameacas-padrao.json` com os monstros estruturados (conforme escopo escolhido), todos `origem_padrao: true`, `id` estável tipo `seed-<slug>`.
3. `src/db/seed.ts` passa a importar o JSON (substitui/expande `AMEACAS_PADRAO`). Verificar que o seed idempotente continua certo.
4. `src/domain/bestiarioBusca.ts` (puro, TDD): `filtrarAmeacas(lista, termo)` — case-insensitive por nome (e tipo/ND se decidido).
5. UI: barra de busca na lista de Ameaças em `Cadastros` (e `Montar`), usando o filtro puro. Smoke test.
6. UI: ação "Usar como base" no template → abre `AmeacaForm` pré-preenchido, novo `id`, `origem_padrao: false`. Smoke test.
7. UI: badge "padrão" + bloquear exclusão de `origem_padrao` (se decidido).
8. Verificação final: `tsc` + `vitest` + `npm run build`.

## Decisão de arquitetura de UI: migrar para Tailwind + componentes próprios

O usuário decidiu **migrar toda a UI para Tailwind CSS com uma biblioteca de componentes próprios** (Button, Input, Card, Modal, Badge, etc.). Hoje a UI usa classes em `src/App.css` + estilos inline com CSS variables (tokens em `src/index.css`: `--rubi`, `--ouro`, `--cor-fundo`, `--tam-controle: 44px`, fonte Cinzel, etc.).

**Trate isso como um ciclo próprio (sugestão: C1.5 — Migração para Tailwind), idealmente ANTES do C2**, para o C2 já nascer com os componentes novos. Brainstorm + spec + plano normais.

Pontos para o brainstorm da migração:
- **Tokens → tema Tailwind:** portar as CSS variables atuais para `tailwind.config` (cores rubi/ouro/superfícies/bordas, fonte display Cinzel, altura de controle 44px, radius). Manter a identidade visual T20 (rubi-escuro + ouro, serifada).
- **Biblioteca de componentes própria:** definir o conjunto mínimo (`Button` com variantes rubi/ouro/perigo, `Input`/`NumberInput`, `Textarea`, `Card`/`CardAtivo`, `Modal`, `Badge`/tag de condição, `PvBar`, `StatLabel` em versalete). Componentes em `src/ui/components/`.
- **Setup:** Tailwind v4 (plugin Vite `@tailwindcss/vite`) ou v3 (postcss) — escolher; v4 é mais simples com Vite. Dark/tema único (sem alternância) como hoje.
- **Estratégia de migração:** big-bang (reescreve todas as telas de uma vez) vs incremental (componentes novos convivem com App.css até migrar tela a tela). Recomendado incremental por tela: `Cadastros`, `Montar`, `Iniciativa`, `Board`, `Modal`.
- **Cuidado:** não quebrar os smoke tests existentes — eles dependem de **textos e `aria-label`s**, não de classes CSS. Trocar styling sem mexer em texto/aria mantém os testes verdes. Manter botões grandes (44px) e a regra de evitar colisão de `getByText`/`getByLabelText`.
- **Verificação:** `npx tsc --noEmit && npx vitest run` a cada passo; `npm run build` no fim (Tailwind precisa do build/PostCSS configurado).

Ordem recomendada de ciclos a partir daqui: **migração Tailwind (C1.5)** → **bestiário C2** (já usando os componentes novos) → gerador de ameaça por ND (C3) → PJs completos/import (C4).

## Comandos úteis

```bash
cd /Users/andrewozniack/rpg
git status && git log --oneline -8        # estado
npx tsc --noEmit && npx vitest run        # checagem (use rtk proxy se a saída vier estranha)
python3 -c "import pypdf; print('ok')"    # extração disponível
```
