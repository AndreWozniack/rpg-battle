# Mestre de Batalha T20 — Walking Skeleton (Ciclo 1) — Design

**Data:** 2026-06-19
**Status:** Aprovado (aguardando revisão final do spec)
**Branch:** controle-batalha-t20 (continua sem merge)

## Contexto e mudança de rumo

O MVP de tela única (Tasks 1–17) não bate com o modelo mental do mestre. A
ferramenta é **para o MESTRE rodar combates de Tormenta 20 na mesa**, controlando
**várias ameaças ao mesmo tempo**, num app **multi-fase**. Esta spec redefine o
produto como **Mestre de Batalha T20** e descreve o **Ciclo 1 — walking
skeleton**: o fluxo inteiro ponta a ponta, raso, validando a arquitetura de
telas. Os ciclos seguintes enriquecem cada parte.

Esta spec **absorve** a de identidade visual
(`2026-06-19-identidade-visual-t20-design.md`): o tema T20 entra aqui como
fundação. Aquele plano isolado fica suspenso.

**Decisões aprovadas (brainstorming):**
- Recomeçar a **UI do zero**; reusar `domain/combat` (testado) e adaptar `db`.
- Ficha de ameaça **completa** (estilo Fichas de Nimb).
- Iniciativa: app **rola opcional** (d20 + Des) **ou** mestre digita; demais
  rolagens seguem físicas.
- Construir como **walking skeleton** primeiro.
- Board é **do mestre**: foco na ameaça do turno + **lista de todas as ameaças**
  sempre controlável + **marcador de miniatura** por combatente + PJs
  secundários.

## Roadmap (contexto; só o C1 é desta spec)

1. **C1 — Walking skeleton + IDV + shell** (ESTA spec).
2. C2 — Bestiário-template padrão (extração core Ameaças + Coração de Rubi).
3. C3 — Criação de ameaça por ND (fluxo Fichas de Nimb; porta threatGenerator).
4. C4 — Registro completo de PJs (import de ficha / PDF escaneado = Should).
5. C5 (futuro) — campanhas/sessões; polish tablet.

## Princípios

- **App do mestre, mesa presencial.** Rastreia estado. Rola **só iniciativa**
  (opcional); ataque/dano continuam em dados físicos.
- **Lógica em funções puras** (`domain/`), reusada da base existente.
- **Skeleton fino mas inteiro.** Cada fase existe e conecta; profundidade vem
  nos ciclos 2–4.
- **IDV de Tormenta**, botões grandes (~44px; futuro tablet).
- **Criar/editar ficha = sempre em modal** sobrepondo a tela.

## Stack

Mantém: **Tauri + React + TS + Vite**, **SQLite** via `tauri-plugin-sql`,
**Zustand**. Fonte de display **Cinzel** empacotada via `@fontsource/cinzel`.

## Arquitetura — módulos

| Módulo | Faz | Depende de |
|--------|-----|-----------|
| `domain/types` | tipos ricos: `Ameaca`, `Player`, `Combatente`, `Batalha`, `Ataque`, `Habilidade`, `ConditionTag` | nada |
| `domain/combat` | regras puras já testadas: ordenar iniciativa, turno±, dano/cura, condição, spawn, isDown | tipos |
| `domain/dados` | **novo**: rolagem pura testável (`rolarD20`, `rolarIniciativa`) com RNG injetável | nada |
| `db` | migrations + CRUD: `ameacas` (templates+custom), `players`, `batalha_ativa` | tauri-plugin-sql |
| `store/app` | **novo**: máquina de fases (`cadastros`→`montar`→`iniciativa`→`board`) + dados em memória | domain, db |
| `ui/shell` | layout raiz + navegação de fase + `<Modal>` reusável | store |
| `ui/cadastros` | listas de PJs e Ameaças; abrir modal criar/editar | store, db |
| `ui/montar` | dois menus (PJs / Ameaças) + selecionar p/ batalha | store |
| `ui/iniciativa` | rolar (app) ou digitar; prévia ordenada; confirmar | store, domain/dados, domain/combat |
| `ui/board` | trilha de iniciativa, ficha completa da ameaça ativa, lista de todas as ameaças (com marcador), cards de PJ, próximo/anterior | store, domain/combat |

**Reuso da base:** `domain/combat.ts` e `domain/conditions.ts` ficam como
estão. `domain/types.ts` é **expandido** (campos novos opcionais — não quebra os
testes existentes). `db` é adaptado/expandido. **Toda a antiga camada `ui/`
(CombatantCard, Tracker, EncounterBuilder, Bestiary) e o `App.tsx` antigo são
substituídos.** O `store/combat.ts` antigo é substituído por `store/app.ts`.

## Modelo de dados (rico; skeleton implementa o núcleo)

```
Ataque        { nome, texto }                    // ex: "Toque corruptor", "+40, 6d6+20"
Habilidade    { nome, texto }                    // ex: "Dobra no tempo", "lança 2 magias..."

Ameaca (template padrão OU custom do mestre)
  id, nome
  nd?            // nível de desafio (texto/num) — referência
  tipo?, tamanho?            // "Construto (lefeu)", "Médio"
  pv_max, defesa
  init_bonus     // Des; usado na rolagem de iniciativa
  deslocamento?  // "9m / voo 18m"
  fort?, ref?, von?
  pm_max?
  imunidades?, resistencias?, pericias?   // texto livre no skeleton
  ataques: Ataque[]
  habilidades: Habilidade[]
  notas?
  origem_padrao?  // true = veio do seed de templates (C2 enche; C1 com 2-3)

Player (PJ)
  id, nome
  nivel?
  init_bonus     // Des
  pv_max?, defesa?
  ataques?: Ataque[]
  notas?

Combatente (instância dentro da batalha)
  id
  origem: { tipo: "ameaca"; ameaca_id } | { tipo: "pj"; player_id }
  nome_display   // editável; "Goblin 1".."Goblin N" no spawn
  marcador?      // qual miniatura/token na mesa (cor/número/texto livre)
  iniciativa     // total (rolado no app ou digitado)
  init_bonus     // copiado p/ permitir rolar no app
  pv_atual?, pv_max?, defesa?
  ficha          // snapshot dos campos de exibição (ataques, habilidades, desloc, saves, imunidades…) p/ o board não depender do template
  condicoes: ConditionTag[]

Batalha (ativa)
  id, rodada, turno_atual_idx
  combatentes: Combatente[]   // ordenados por iniciativa desc
```

**Snapshot na ficha:** ao adicionar uma ameaça à batalha, copia-se os campos de
exibição para `Combatente.ficha`, para que editar/excluir o template depois não
afete a luta em andamento (mesma lógica do `spawn` atual).

## Fluxo (as 4 fases)

1. **Cadastros (home).** Duas seções: **Personagens** (PJs) e **Ameaças**.
   Cada item é um card com nome; botão **+ Novo** e editar abrem **modal**.
   Botão **Montar batalha** → fase 2. (Seed: 2–3 ameaças padrão T20 já
   aparecem na lista de Ameaças, marcadas como template.)
2. **Montar batalha.** Dois menus lado a lado: PJs e Ameaças (cards com nome).
   Clicar adiciona à lista da batalha. Ameaça do bestiário aceita **quantidade**
   → vira "Goblin 1..N" (reusa `spawn`). Cada combatente adicionado pode receber
   um **marcador** (miniatura). Botão **Iniciativa** → fase 3.
   *(Busca de templates padrão e clonar+editar stats = C2.)*
3. **Iniciativa.** Lista de todos os combatentes selecionados. Cada linha:
   nome, tipo, bônus de Des, **botão rolar** (d20+Des preenche o total) **e**
   campo editável do total. Botão **Rolar todas as ameaças** (em lote). Chip
   mostra a quebra (`d20 30 +3`). **Prévia da ordem** atualiza ao vivo
   (`sortByInitiative`); sem valor fica por último. Empate mantém ordem de
   inserção. Botão **Confirmar e ir pro board** → fase 4.
4. **Board (combate).** Topo: nº da rodada + **Próximo/Anterior** + **trilha de
   iniciativa** (ordem inteira, turno atual em ouro). Centro: **ficha completa**
   do combatente do turno (se ameaça: PV+dano/cura, Defesa/saves/deslocamento,
   ataques, habilidades, imunidades, condições; com **marcador**). Sempre
   visível: **lista de todas as ameaças** da luta (linhas compactas com
   marcador, barra de PV, dano/cura rápido, clique foca/expande). Lateral: PJs
   em **cards menores** (nome, PV, Defesa, marcador). Dano/cura/condições reusam
   `domain/combat`. **Auto-save** a cada mudança; reabrir o app restaura a luta.

## Rolagem de iniciativa (`domain/dados`, puro/testável)

```
rolarD20(rng = Math.random): number            // 1..20
rolarIniciativa(initBonus, rng): { d20, total } // total = d20 + initBonus
```

RNG injetável → testes determinísticos (rng fixo). A UI usa `Math.random` por
padrão; "Rolar todas as ameaças" aplica a cada ameaça.

## UI + IDV

- Tema único rubi-escuro + ouro; tokens em `index.css` (rubi/ouro/fundo/borda/
  `--tam-controle: 44px`). Fonte de display **Cinzel** (local). Títulos/nomes
  serifados; labels de stat em **versalete**; combatente ativo com borda
  dourada.
- **`<Modal>`** reusável (overlay escurecido + painel central) para todo
  criar/editar de ficha.
- Botões/inputs grandes (~44px).

## Persistência

- `players` e `ameacas` sempre no SQLite. `ameacas` inclui os 2–3 templates
  padrão (seed idempotente no boot; C2 troca por extração real).
- **Batalha ativa** persiste (uma só) — fechar/reabrir restaura fase `board` na
  posição. Mappers no estilo dos atuais (JSON em coluna `data`).

## Erros + edge cases

- Iniciativa sem valor → fica por último na prévia; `Confirmar` permitido
  (mestre resolve na hora). Empate → ordem de inserção (estável).
- Dano > PV → trava em 0 + badge "Inconsciente/Morrendo". Cura > max → trava no
  max. (reusa `applyDamage`/`applyHeal`.)
- Remover combatente no board reusa a correção por id já feita
  (`removeCombatant`).
- Erro de DB → toast, sem derrubar o app (persist com `.catch`).
- Sem PJs/sem ameaças → empty states claros nas fases.

## Testes

- **`domain/dados`** (TDD, puro): `rolarD20` (faixa 1..20 com rng nos extremos),
  `rolarIniciativa` (total = d20 + bônus; rng determinístico).
- **`domain/combat`**: suíte existente (40+) continua verde; expansão de tipos
  não altera comportamento.
- **`db`**: mappers de `ameaca`/`player`/`batalha` (round-trip) — puros,
  testáveis como os atuais.
- **`store/app`**: transições de fase e ações de batalha (mock do `db`), no
  estilo do teste atual do store.
- **UI**: smoke tests por fase (render + ação principal): cadastrar via modal,
  montar seleção, rolar/ordenar iniciativa, próximo turno no board. Lógica vive
  fora dos componentes.
- **Visual/e2e:** manual no app real (o usuário assume), fora da suíte
  automatizada.

## Fora de escopo (C1)

- Extração real do bestiário dos PDFs (C2) — C1 usa 2–3 seeds mínimos.
- Busca de templates + clonar/editar stats de padrão (C2).
- Gerador de ameaça por ND / fluxo completo Fichas de Nimb (C3).
- Ficha de PJ rica + import de ficha / leitura de PDF escaneado (C4).
- Campanhas/sessões (C5).
- Modelagem estruturada de ataque (bônus/dano separados) e perícias como dados —
  no C1 são texto livre.
