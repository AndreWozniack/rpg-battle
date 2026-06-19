# Controle de Batalha T20 — Design

**Data:** 2026-06-18
**Status:** Aprovado (aguardando revisão final do spec)

## Contexto

Ferramenta de apoio para mestrar RPG presencial (sistema Tormenta 20).
Substitui o uso atual do Figma como controle de batalha (gambiarra). Primeira
peça de uma ferramenta maior; soundpad e visualizador de PDF com marcadores
virão depois, em ciclos próprios.

**Fica fora deste projeto:** anotações/campanha (continuam no Notion), fichas
completas de PJ (continuam no Figma), soundpad e PDF (projetos futuros).

## Princípios

- **Apoio presencial:** todas as rolagens são com dados físicos. O app **só
  rastreia** — nunca rola. O mestre digita os resultados.
- **Rápido na mesa:** mínimo de digitação durante o combate.
- **Lógica fora da UI:** regras em funções puras testáveis.

## Stack

- **Tauri** (shell Rust) + **React + TypeScript + Vite** (frontend).
- **SQLite** via `tauri-plugin-sql` (migrations + queries). Persiste bestiário e
  combate ativo.
- **Zustand** para o estado do combate ao vivo (espelhado no SQLite via
  auto-save com debounce).

## Arquitetura — módulos

Cada módulo tem um propósito, interface definida, testável isolado.

| Módulo | Faz | Depende de |
|--------|-----|-----------|
| `db` | migrations + funções de query (CRUD bestiário, salvar/carregar encontro) | tauri-plugin-sql |
| `domain` | tipos puros + lógica de regras (funções puras) | nada |
| `store` | estado do combate ativo (ordem, turno, rodada) | domain |
| `ui/Bestiary` | listar/criar/editar monstros | db, domain |
| `ui/Encounter` | montar combate (spawn bestiário, avulso, PJ leve) | db, store |
| `ui/Tracker` | ordem de iniciativa, ponteiro de turno, rodada, cards | store, domain |

**Lógica do `domain` (funções puras, alvo de TDD):**
- ordenar combatentes por iniciativa decrescente
- avançar/voltar turno, com wrap de rodada (fim da lista → rodada++)
- aplicar dano/cura com clamp (0 ≤ pv ≤ pv_max)
- toggle de condição (com rodadas opcionais)
- spawn de N instâncias com nomes sequenciais ("Goblin 1".."Goblin N")

## Modelo de dados

```
Monster (bestiário, reutilizável)
  id, nome
  pv_max, defesa
  init_bonus        // lembrete; mestre rola d20 + isso e digita o total
  pm_max?           // opcional
  ataques: [{ nome, texto }]   // ex: { "Adaga", "+3, 1d4+1" } — referência visual
  notas?

Combatant (instância dentro do combate ativo)
  id, encounter_id
  origem: bestiary(monster_id) | avulso | pj
  nome_display      // "Goblin 1", "Goblin 2"
  iniciativa        // total digitado pelo mestre
  pv_atual, pv_max  // pj: opcional
  condicoes: [{ nome, rodadas? }]
  defesa?, ataques? // copiados do monstro p/ referência; pj não tem

Encounter (combate ativo)
  id, nome?, rodada, turno_atual_idx
  combatants: [...] // ordenados por iniciativa desc
```

**Condições T20:** lista predefinida editável, aplicada como tags com rodadas
opcionais. Conjunto inicial: Atordoado, Caído, Cego, Surdo, Surpreso,
Vulnerável, Indefeso, Apavorado, Abalado, Lento, Ofuscado, Pasmo, Enjoado,
Fraco, Exausto, Fascinado, Frustrado, Agarrado, Imóvel, Inconsciente,
Envenenado, Sangrando, Em Chamas, Enredado.

**Persistência:** bestiário sempre no SQLite. Combate ativo também persiste —
fechar e reabrir o app restaura a luta onde parou. Avulso pode ser promovido a
permanente ("salvar no bestiário").

## UI + fluxo

**Layout:** tela única, 2 painéis.
- **Esquerda (Tracker, foco):** lista ordenada por iniciativa ↓. Linha atual
  destacada. Topo: nº da rodada + `Próximo` / `Anterior`. `Próximo` no fim da
  lista → rodada++.
- **Direita (painel contextual):** Bestiário **ou** detalhe do combatente
  selecionado.

**Card de combatante:**
- Nome + iniciativa. Barra PV (`atual/max`), botões `−` `+` e campo de dano/cura
  rápido.
- Tags de condição (add/remover, rodadas opcionais).
- 0 PV → badge "Inconsciente/Morrendo".
- Inimigo: mostra Defesa + ataques (referência). PJ: só nome/init/PV.
- Botão remover (morreu/fugiu).

**Fluxo de montar combate:**
1. `Novo combate`.
2. Adicionar combatentes: do bestiário (digita quantidade → "Goblin 1..N"),
   avulso (form rápido), ou PJ leve (nome + iniciativa + PV opcional).
3. Digitar a iniciativa de cada → app ordena ↓.
4. `Iniciar` → rodada 1, ponteiro no topo.
5. Rodar: `Próximo`, aplicar dano/cura, toggle condições, remover caídos.
6. Auto-save a cada mudança. Reabrir o app → combate restaurado.

**Bestiário (painel direito):** busca + lista. Form de criar/editar (nome, PV,
Defesa, init bônus, PM opcional, ataques, notas).

## Erros + edge cases

- Dano > PV → trava em 0, badge "Inconsciente/Morrendo". Cura tira do 0.
- Cura > PV max → trava no PV max.
- Empate de iniciativa → mantém ordem de inserção; desempate manual via
  arrastar/setas.
- Sem monstros / sem combate ativo → empty states claros.
- Erro de DB → toast, sem derrubar o app.
- Auto-save com debounce para evitar corrida de escrita.

## Testes

- **`domain`** (TDD, funções puras): ordenação de iniciativa, avançar turno +
  wrap de rodada, clamp de dano/cura, toggle de condição, spawn N.
- **`db`** (integração): CRUD do bestiário e save/load do encontro contra
  SQLite temporário.
- **UI:** smoke tests depois; a lógica vive fora dos componentes.

## Fora de escopo (futuro)

- Soundpad (scenes + loops em camadas) — substitui OBS + YouTube.
- Visualizador de PDF com marcadores rápidos.
- IA para falas de NPC e descrições de salas.
- Integrações de leitura com Notion/Figma/Pinterest.
