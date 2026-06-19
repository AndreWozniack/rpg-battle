# Controle de Batalha T20 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App desktop (Tauri) que rastreia combates de Tormenta 20 — bestiário reutilizável, iniciativa, PV e condições — sem rolar dados (rolagens são físicas).

**Architecture:** Frontend React/TS dividido em camadas: `domain` (lógica pura, sem I/O), `db` (SQLite via tauri-plugin-sql), `store` (Zustand, estado do combate ativo com auto-save), e `ui` (componentes finos). A lógica de regras vive em funções puras testadas por TDD; a UI só renderiza e dispara ações.

**Tech Stack:** Tauri 2, React 18 + TypeScript + Vite, Zustand, `@tauri-apps/plugin-sql` (SQLite), Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-06-18-controle-batalha-t20-design.md`

---

## Estrutura de arquivos

```
src/
  domain/
    types.ts          # tipos puros (Monster, Combatant, Encounter, ...)
    combat.ts         # lógica pura: ordenar, turnos, dano/cura, condições, spawn
    conditions.ts     # lista predefinida de condições T20
  db/
    mappers.ts        # row <-> objeto (puro, testável)
    client.ts         # Database.load + schema (CREATE TABLE IF NOT EXISTS)
    bestiary.ts       # CRUD de monstros
    encounter.ts      # save/load/clear do combate ativo
  store/
    combat.ts         # Zustand: estado do combate + ações + auto-save
  ui/
    CombatantCard.tsx # card: PV, dano/cura, condições, ataques
    Tracker.tsx       # lista por iniciativa, turno/rodada
    EncounterBuilder.tsx # montar combate (bestiário/avulso/pj)
    Bestiary.tsx      # listar/criar/editar monstros
  App.tsx             # shell 2 painéis + carregar combate ativo no boot
  main.tsx
src-tauri/
  src/lib.rs          # registra tauri-plugin-sql
  Cargo.toml
  capabilities/default.json
tests espelham src/ em arquivos *.test.ts(x)
```

---

## Task 1: Scaffold do projeto

**Files:**
- Create: projeto Vite React-TS + Tauri na raiz `/Users/andrewozniack/rpg`
- Create: `vitest.config.ts`, `src/test/setup.ts`

- [ ] **Step 1: Scaffold Vite React-TS na raiz**

Run:
```bash
npm create vite@latest . -- --template react-ts
```
Se perguntar sobre diretório não-vazio, escolher **"Ignore files and continue"** (preserva `.git`, `docs/`, `.gitignore`).
Depois: `npm install`

- [ ] **Step 2: Adicionar Tauri**

Run:
```bash
npm install -D @tauri-apps/cli@latest
npx tauri init
```
Respostas: app name `rpg-battle`; window title `RPG Battle`; frontend dev `http://localhost:5173`; dist relativo `../dist`; dev command `npm run dev`; build command `npm run build`.

- [ ] **Step 3: Instalar deps de runtime e teste**

Run:
```bash
npm install zustand @tauri-apps/plugin-sql
npm install -D vitest @testing-library/react @testing-library/jest-dom jsdom
```

- [ ] **Step 4: Configurar Vitest**

Create `vitest.config.ts`:
```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
  },
});
```

Create `src/test/setup.ts`:
```ts
import "@testing-library/jest-dom";
```

Add ao `package.json` em `"scripts"`:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 5: Smoke do scaffold**

Run: `npm run test`
Expected: "No test files found" (exit 0) — Vitest configurado, sem testes ainda.
Run: `npm run build`
Expected: build TS+Vite passa sem erro.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "chore: scaffold Tauri + React/TS + Vitest"
```

---

## Task 2: Tipos do domínio

**Files:**
- Create: `src/domain/types.ts`

- [ ] **Step 1: Escrever os tipos**

Create `src/domain/types.ts`:
```ts
export type Attack = { nome: string; texto: string };

export type Monster = {
  id: string;
  nome: string;
  pv_max: number;
  defesa: number;
  init_bonus: number;
  pm_max?: number;
  ataques: Attack[];
  notas?: string;
};

export type ConditionTag = { nome: string; rodadas?: number };

export type CombatantOrigin =
  | { tipo: "bestiary"; monster_id: string }
  | { tipo: "avulso" }
  | { tipo: "pj" };

export type Combatant = {
  id: string;
  nome_display: string;
  origem: CombatantOrigin;
  iniciativa: number;
  pv_atual?: number; // pj: opcional
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  condicoes: ConditionTag[];
};

export type Encounter = {
  id: string;
  nome?: string;
  rodada: number;
  turno_atual_idx: number;
  combatants: Combatant[];
};
```

- [ ] **Step 2: Verificar typecheck**

Run: `npx tsc --noEmit`
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add src/domain/types.ts
git commit -m "feat: tipos do domínio de combate"
```

---

## Task 3: Ordenar por iniciativa

**Files:**
- Create: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

- [ ] **Step 1: Teste que falha**

Create `src/domain/combat.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { sortByInitiative } from "./combat";
import type { Combatant } from "./types";

function c(id: string, iniciativa: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa, condicoes: [] };
}

describe("sortByInitiative", () => {
  it("ordena decrescente por iniciativa", () => {
    const out = sortByInitiative([c("a", 5), c("b", 18), c("c", 12)]);
    expect(out.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("empate mantém ordem de inserção (estável)", () => {
    const out = sortByInitiative([c("a", 10), c("b", 10), c("c", 10)]);
    expect(out.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("não muta o array de entrada", () => {
    const input = [c("a", 1), c("b", 2)];
    sortByInitiative(input);
    expect(input.map((x) => x.id)).toEqual(["a", "b"]);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL ("sortByInitiative is not a function" / módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/domain/combat.ts`:
```ts
import type { Combatant } from "./types";

export function sortByInitiative(combatants: Combatant[]): Combatant[] {
  return combatants
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.iniciativa - a.c.iniciativa || a.i - b.i)
    .map((x) => x.c);
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS (3 testes).

- [ ] **Step 5: Commit**

```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: ordenar combatentes por iniciativa (estável)"
```

---

## Task 4: Avançar/voltar turno com wrap de rodada

**Files:**
- Modify: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

- [ ] **Step 1: Teste que falha**

Append em `src/domain/combat.test.ts`:
```ts
import { nextTurn, prevTurn } from "./combat";
import type { Encounter } from "./types";

function enc(idx: number, rodada: number): Encounter {
  return {
    id: "e1",
    rodada,
    turno_atual_idx: idx,
    combatants: [c("a", 3), c("b", 2), c("c", 1)],
  };
}

describe("nextTurn", () => {
  it("avança o índice", () => {
    expect(nextTurn(enc(0, 1)).turno_atual_idx).toBe(1);
  });
  it("no fim da lista volta ao topo e incrementa rodada", () => {
    const out = nextTurn(enc(2, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(2);
  });
});

describe("prevTurn", () => {
  it("volta o índice", () => {
    expect(prevTurn(enc(1, 2)).turno_atual_idx).toBe(0);
  });
  it("no topo volta pro fim e decrementa rodada", () => {
    const out = prevTurn(enc(0, 2));
    expect(out.turno_atual_idx).toBe(2);
    expect(out.rodada).toBe(1);
  });
  it("não decrementa rodada abaixo de 1", () => {
    const out = prevTurn(enc(0, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(1);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL ("nextTurn is not a function").

- [ ] **Step 3: Implementar**

Append em `src/domain/combat.ts`:
```ts
import type { Encounter } from "./types";

export function nextTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atEnd = e.turno_atual_idx >= n - 1;
  return {
    ...e,
    turno_atual_idx: atEnd ? 0 : e.turno_atual_idx + 1,
    rodada: atEnd ? e.rodada + 1 : e.rodada,
  };
}

export function prevTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atStart = e.turno_atual_idx <= 0;
  if (atStart && e.rodada <= 1) return { ...e, turno_atual_idx: 0, rodada: 1 };
  return {
    ...e,
    turno_atual_idx: atStart ? n - 1 : e.turno_atual_idx - 1,
    rodada: atStart ? e.rodada - 1 : e.rodada,
  };
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: avançar/voltar turno com wrap de rodada"
```

---

## Task 5: Dano e cura com clamp

**Files:**
- Modify: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

- [ ] **Step 1: Teste que falha**

Append em `src/domain/combat.test.ts`:
```ts
import { applyDamage, applyHeal, isDown } from "./combat";

function cpv(pv: number, max: number): Combatant {
  return {
    id: "x", nome_display: "x", origem: { tipo: "bestiary", monster_id: "m" },
    iniciativa: 0, pv_atual: pv, pv_max: max, condicoes: [],
  };
}

describe("applyDamage", () => {
  it("reduz o PV", () => {
    expect(applyDamage(cpv(10, 10), 3).pv_atual).toBe(7);
  });
  it("trava em 0 (não fica negativo)", () => {
    expect(applyDamage(cpv(5, 10), 99).pv_atual).toBe(0);
  });
  it("PJ sem PV é no-op", () => {
    const pj: Combatant = { id: "p", nome_display: "p", origem: { tipo: "pj" }, iniciativa: 0, condicoes: [] };
    expect(applyDamage(pj, 5).pv_atual).toBeUndefined();
  });
});

describe("applyHeal", () => {
  it("aumenta o PV", () => {
    expect(applyHeal(cpv(2, 10), 3).pv_atual).toBe(5);
  });
  it("trava no PV máximo", () => {
    expect(applyHeal(cpv(8, 10), 99).pv_atual).toBe(10);
  });
  it("cura tira do 0", () => {
    expect(applyHeal(cpv(0, 10), 4).pv_atual).toBe(4);
  });
});

describe("isDown", () => {
  it("true quando PV é 0", () => {
    expect(isDown(cpv(0, 10))).toBe(true);
  });
  it("false quando PV > 0", () => {
    expect(isDown(cpv(1, 10))).toBe(false);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL ("applyDamage is not a function").

- [ ] **Step 3: Implementar**

Append em `src/domain/combat.ts`:
```ts
export function applyDamage(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  return { ...c, pv_atual: Math.max(0, c.pv_atual - amount) };
}

export function applyHeal(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  const teto = c.pv_max ?? c.pv_atual + amount;
  return { ...c, pv_atual: Math.min(teto, c.pv_atual + amount) };
}

export function isDown(c: Combatant): boolean {
  return c.pv_atual === 0;
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: dano/cura com clamp e isDown"
```

---

## Task 6: Toggle de condição

**Files:**
- Modify: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

- [ ] **Step 1: Teste que falha**

Append em `src/domain/combat.test.ts`:
```ts
import { toggleCondition } from "./combat";

describe("toggleCondition", () => {
  const base = cpv(10, 10);
  it("adiciona condição ausente", () => {
    const out = toggleCondition(base, { nome: "Atordoado" });
    expect(out.condicoes).toEqual([{ nome: "Atordoado" }]);
  });
  it("remove condição já presente (mesmo nome)", () => {
    const withCond = { ...base, condicoes: [{ nome: "Atordoado", rodadas: 2 }] };
    expect(toggleCondition(withCond, { nome: "Atordoado" }).condicoes).toEqual([]);
  });
  it("preserva outras condições", () => {
    const withCond = { ...base, condicoes: [{ nome: "Caído" }] };
    const out = toggleCondition(withCond, { nome: "Cego" });
    expect(out.condicoes.map((x) => x.nome)).toEqual(["Caído", "Cego"]);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL ("toggleCondition is not a function").

- [ ] **Step 3: Implementar**

Append em `src/domain/combat.ts`:
```ts
import type { ConditionTag } from "./types";

export function toggleCondition(c: Combatant, cond: ConditionTag): Combatant {
  const existe = c.condicoes.some((x) => x.nome === cond.nome);
  const condicoes = existe
    ? c.condicoes.filter((x) => x.nome !== cond.nome)
    : [...c.condicoes, cond];
  return { ...c, condicoes };
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: toggle de condição"
```

---

## Task 7: Spawn de N instâncias

**Files:**
- Modify: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

- [ ] **Step 1: Teste que falha**

Append em `src/domain/combat.test.ts`:
```ts
import { spawn } from "./combat";
import type { Monster } from "./types";

const goblin: Monster = {
  id: "m-goblin", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  ataques: [{ nome: "Adaga", texto: "+4, 1d4+1" }],
};

describe("spawn", () => {
  it("cria N combatentes com nomes sequenciais", () => {
    const out = spawn(goblin, 3, () => "id");
    expect(out.map((x) => x.nome_display)).toEqual(["Goblin 1", "Goblin 2", "Goblin 3"]);
  });
  it("copia PV/Defesa/ataques e marca origem bestiary", () => {
    const [g] = spawn(goblin, 1, () => "id-1");
    expect(g.pv_atual).toBe(9);
    expect(g.pv_max).toBe(9);
    expect(g.defesa).toBe(14);
    expect(g.iniciativa).toBe(0);
    expect(g.origem).toEqual({ tipo: "bestiary", monster_id: "m-goblin" });
    expect(g.ataques).toEqual([{ nome: "Adaga", texto: "+4, 1d4+1" }]);
  });
  it("N=1 usa nome sem sufixo numérico", () => {
    const [g] = spawn(goblin, 1, () => "id-1");
    expect(g.nome_display).toBe("Goblin");
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL ("spawn is not a function").

- [ ] **Step 3: Implementar**

Append em `src/domain/combat.ts`:
```ts
import type { Monster } from "./types";

export function spawn(m: Monster, count: number, genId: () => string): Combatant[] {
  return Array.from({ length: count }, (_, i) => ({
    id: genId(),
    nome_display: count === 1 ? m.nome : `${m.nome} ${i + 1}`,
    origem: { tipo: "bestiary", monster_id: m.id },
    iniciativa: 0,
    pv_atual: m.pv_max,
    pv_max: m.pv_max,
    defesa: m.defesa,
    ataques: m.ataques,
    condicoes: [],
  }));
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: spawn de N instâncias do bestiário"
```

---

## Task 8: Lista de condições T20

**Files:**
- Create: `src/domain/conditions.ts`

- [ ] **Step 1: Escrever a lista**

Create `src/domain/conditions.ts`:
```ts
// Conjunto inicial de condições de Tormenta 20. Editável pelo usuário no futuro.
export const CONDICOES_T20: string[] = [
  "Abalado", "Agarrado", "Apavorado", "Atordoado", "Caído", "Cego",
  "Em Chamas", "Enjoado", "Enredado", "Envenenado", "Exausto", "Fascinado",
  "Fraco", "Frustrado", "Imóvel", "Inconsciente", "Lento", "Ofuscado",
  "Pasmo", "Sangrando", "Surdo", "Surpreso", "Vulnerável", "Indefeso",
];
```

- [ ] **Step 2: Verificar typecheck**

Run: `npx tsc --noEmit`
Expected: sem erros.

- [ ] **Step 3: Commit**

```bash
git add src/domain/conditions.ts
git commit -m "feat: lista predefinida de condições T20"
```

---

## Task 9: Mappers do DB (puros)

**Files:**
- Create: `src/db/mappers.ts`
- Test: `src/db/mappers.test.ts`

- [ ] **Step 1: Teste que falha**

Create `src/db/mappers.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { rowToMonster, monsterToRow, rowToEncounter, encounterToRow } from "./mappers";
import type { Monster, Encounter } from "../domain/types";

const monster: Monster = {
  id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  pm_max: undefined, ataques: [{ nome: "Adaga", texto: "+4" }], notas: "covarde",
};

describe("monster mappers", () => {
  it("round-trip monster -> row -> monster", () => {
    expect(rowToMonster(monsterToRow(monster))).toEqual(monster);
  });
  it("serializa ataques como JSON na row", () => {
    expect(monsterToRow(monster).ataques).toBe('[{"nome":"Adaga","texto":"+4"}]');
  });
});

const encounter: Encounter = {
  id: "e1", nome: "Emboscada", rodada: 2, turno_atual_idx: 1,
  combatants: [
    { id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" },
      iniciativa: 12, pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [{ nome: "Caído" }] },
  ],
};

describe("encounter mappers", () => {
  it("round-trip encounter -> row -> encounter", () => {
    expect(rowToEncounter(encounterToRow(encounter))).toEqual(encounter);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/db/mappers.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/db/mappers.ts`:
```ts
import type { Monster, Encounter, Combatant } from "../domain/types";

export type MonsterRow = {
  id: string; nome: string; pv_max: number; defesa: number; init_bonus: number;
  pm_max: number | null; ataques: string; notas: string | null;
};

export function monsterToRow(m: Monster): MonsterRow {
  return {
    id: m.id, nome: m.nome, pv_max: m.pv_max, defesa: m.defesa,
    init_bonus: m.init_bonus, pm_max: m.pm_max ?? null,
    ataques: JSON.stringify(m.ataques), notas: m.notas ?? null,
  };
}

export function rowToMonster(r: MonsterRow): Monster {
  const m: Monster = {
    id: r.id, nome: r.nome, pv_max: r.pv_max, defesa: r.defesa,
    init_bonus: r.init_bonus, ataques: JSON.parse(r.ataques) as Monster["ataques"],
  };
  if (r.pm_max !== null) m.pm_max = r.pm_max;
  if (r.notas !== null) m.notas = r.notas;
  return m;
}

export type EncounterRow = {
  id: string; nome: string | null; rodada: number; turno_atual_idx: number;
  ativo: number; data: string;
};

export function encounterToRow(e: Encounter): EncounterRow {
  return {
    id: e.id, nome: e.nome ?? null, rodada: e.rodada,
    turno_atual_idx: e.turno_atual_idx, ativo: 1,
    data: JSON.stringify(e.combatants),
  };
}

export function rowToEncounter(r: EncounterRow): Encounter {
  const e: Encounter = {
    id: r.id, rodada: r.rodada, turno_atual_idx: r.turno_atual_idx,
    combatants: JSON.parse(r.data) as Combatant[],
  };
  if (r.nome !== null) e.nome = r.nome;
  return e;
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/db/mappers.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/db/mappers.ts src/db/mappers.test.ts
git commit -m "feat: mappers row<->objeto do DB"
```

---

## Task 10: Registrar tauri-plugin-sql (Rust)

**Files:**
- Modify: `src-tauri/Cargo.toml`
- Modify: `src-tauri/src/lib.rs`
- Modify: `src-tauri/capabilities/default.json`

- [ ] **Step 1: Adicionar dependência Rust**

Em `src-tauri/Cargo.toml`, na seção `[dependencies]`, adicionar:
```toml
tauri-plugin-sql = { version = "2", features = ["sqlite"] }
```

- [ ] **Step 2: Registrar o plugin**

Em `src-tauri/src/lib.rs`, dentro de `tauri::Builder::default()`, adicionar a linha do plugin antes de `.run(...)`:
```rust
        .plugin(tauri_plugin_sql::Builder::new().build())
```

- [ ] **Step 3: Liberar permissões SQL**

Em `src-tauri/capabilities/default.json`, no array `"permissions"`, adicionar:
```json
"sql:default",
"sql:allow-load",
"sql:allow-execute",
"sql:allow-select"
```

- [ ] **Step 4: Verificar compilação Rust**

Run: `cd src-tauri && cargo check && cd ..`
Expected: compila sem erro (baixa o crate na primeira vez).

- [ ] **Step 5: Commit**

```bash
git add src-tauri/Cargo.toml src-tauri/Cargo.lock src-tauri/src/lib.rs src-tauri/capabilities/default.json
git commit -m "feat: registrar tauri-plugin-sql (sqlite)"
```

---

## Task 11: Cliente DB + acesso a bestiário e encontro

**Files:**
- Create: `src/db/client.ts`
- Create: `src/db/bestiary.ts`
- Create: `src/db/encounter.ts`

> Estes módulos chamam o runtime do Tauri (plugin-sql) e não são testados em Vitest; são exercitados pela verificação manual (Task 17). A lógica testável vive nos mappers (Task 9).

- [ ] **Step 1: Cliente + schema**

Create `src/db/client.ts`:
```ts
import Database from "@tauri-apps/plugin-sql";

let dbPromise: Promise<Database> | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS monsters (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  pv_max INTEGER NOT NULL,
  defesa INTEGER NOT NULL,
  init_bonus INTEGER NOT NULL DEFAULT 0,
  pm_max INTEGER,
  ataques TEXT NOT NULL DEFAULT '[]',
  notas TEXT
);
CREATE TABLE IF NOT EXISTS encounters (
  id TEXT PRIMARY KEY,
  nome TEXT,
  rodada INTEGER NOT NULL DEFAULT 1,
  turno_atual_idx INTEGER NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL DEFAULT '[]'
);
`;

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await Database.load("sqlite:rpgbattle.db");
      await db.execute(SCHEMA);
      return db;
    })();
  }
  return dbPromise;
}
```

- [ ] **Step 2: CRUD do bestiário**

Create `src/db/bestiary.ts`:
```ts
import { getDb } from "./client";
import { monsterToRow, rowToMonster, type MonsterRow } from "./mappers";
import type { Monster } from "../domain/types";

export async function listMonsters(): Promise<Monster[]> {
  const db = await getDb();
  const rows = await db.select<MonsterRow[]>("SELECT * FROM monsters ORDER BY nome");
  return rows.map(rowToMonster);
}

export async function upsertMonster(m: Monster): Promise<void> {
  const db = await getDb();
  const r = monsterToRow(m);
  await db.execute(
    `INSERT INTO monsters (id, nome, pv_max, defesa, init_bonus, pm_max, ataques, notas)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
     ON CONFLICT(id) DO UPDATE SET
       nome=$2, pv_max=$3, defesa=$4, init_bonus=$5, pm_max=$6, ataques=$7, notas=$8`,
    [r.id, r.nome, r.pv_max, r.defesa, r.init_bonus, r.pm_max, r.ataques, r.notas],
  );
}

export async function deleteMonster(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM monsters WHERE id = $1", [id]);
}
```

- [ ] **Step 3: Save/load/clear do encontro ativo**

Create `src/db/encounter.ts`:
```ts
import { getDb } from "./client";
import { encounterToRow, rowToEncounter, type EncounterRow } from "./mappers";
import type { Encounter } from "../domain/types";

export async function saveEncounter(e: Encounter): Promise<void> {
  const db = await getDb();
  const r = encounterToRow(e);
  await db.execute("UPDATE encounters SET ativo = 0 WHERE id != $1", [r.id]);
  await db.execute(
    `INSERT INTO encounters (id, nome, rodada, turno_atual_idx, ativo, data)
     VALUES ($1,$2,$3,$4,1,$5)
     ON CONFLICT(id) DO UPDATE SET
       nome=$2, rodada=$3, turno_atual_idx=$4, ativo=1, data=$5`,
    [r.id, r.nome, r.rodada, r.turno_atual_idx, r.data],
  );
}

export async function loadActiveEncounter(): Promise<Encounter | null> {
  const db = await getDb();
  const rows = await db.select<EncounterRow[]>(
    "SELECT * FROM encounters WHERE ativo = 1 LIMIT 1",
  );
  return rows.length ? rowToEncounter(rows[0]) : null;
}

export async function clearActiveEncounter(): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE encounters SET ativo = 0 WHERE ativo = 1");
}
```

- [ ] **Step 4: Verificar typecheck**

Run: `npx tsc --noEmit`
Expected: sem erros.

- [ ] **Step 5: Commit**

```bash
git add src/db/client.ts src/db/bestiary.ts src/db/encounter.ts
git commit -m "feat: cliente SQLite + acesso a bestiário e encontro"
```

---

## Task 12: Store do combate (Zustand)

**Files:**
- Create: `src/store/combat.ts`
- Test: `src/store/combat.test.ts`

> O teste mocka `src/db/encounter` para isolar a lógica do store e verificar o auto-save.

- [ ] **Step 1: Teste que falha**

Create `src/store/combat.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db/encounter", () => ({
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadActiveEncounter: vi.fn().mockResolvedValue(null),
  clearActiveEncounter: vi.fn().mockResolvedValue(undefined),
}));

import { useCombat } from "./combat";
import { saveEncounter } from "../db/encounter";
import type { Combatant } from "../domain/types";

function c(id: string, ini: number, pv = 10): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa: ini, pv_atual: pv, pv_max: 10, condicoes: [] };
}

beforeEach(() => {
  useCombat.setState({ encounter: null });
  vi.clearAllMocks();
});

describe("useCombat", () => {
  it("startEncounter ordena por iniciativa e zera rodada/turno", () => {
    useCombat.getState().startEncounter([c("a", 5), c("b", 18)]);
    const e = useCombat.getState().encounter!;
    expect(e.combatants.map((x) => x.id)).toEqual(["b", "a"]);
    expect(e.rodada).toBe(1);
    expect(e.turno_atual_idx).toBe(0);
  });

  it("next avança turno", () => {
    useCombat.getState().startEncounter([c("a", 5), c("b", 18)]);
    useCombat.getState().next();
    expect(useCombat.getState().encounter!.turno_atual_idx).toBe(1);
  });

  it("damage aplica clamp no combatente certo", () => {
    useCombat.getState().startEncounter([c("a", 5, 4)]);
    const id = useCombat.getState().encounter!.combatants[0].id;
    useCombat.getState().damage(id, 99);
    expect(useCombat.getState().encounter!.combatants[0].pv_atual).toBe(0);
  });

  it("persiste após mutação", async () => {
    useCombat.getState().startEncounter([c("a", 5)]);
    await Promise.resolve();
    expect(saveEncounter).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/store/combat.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/store/combat.ts`:
```ts
import { create } from "zustand";
import type { Combatant, Encounter, ConditionTag } from "../domain/types";
import {
  sortByInitiative, nextTurn, prevTurn, applyDamage, applyHeal, toggleCondition,
} from "../domain/combat";
import { saveEncounter, loadActiveEncounter, clearActiveEncounter } from "../db/encounter";

const genId = () => crypto.randomUUID();

type CombatState = {
  encounter: Encounter | null;
  startEncounter: (combatants: Combatant[], nome?: string) => void;
  next: () => void;
  prev: () => void;
  damage: (id: string, amount: number) => void;
  heal: (id: string, amount: number) => void;
  toggleCond: (id: string, cond: ConditionTag) => void;
  setIniciativa: (id: string, value: number) => void;
  removeCombatant: (id: string) => void;
  endEncounter: () => void;
  loadActive: () => Promise<void>;
};

function persist(e: Encounter | null) {
  if (e) void saveEncounter(e);
}

function mutateCombatant(e: Encounter, id: string, fn: (c: Combatant) => Combatant): Encounter {
  return { ...e, combatants: e.combatants.map((c) => (c.id === id ? fn(c) : c)) };
}

export const useCombat = create<CombatState>((set, get) => ({
  encounter: null,

  startEncounter: (combatants, nome) => {
    const e: Encounter = {
      id: genId(), nome, rodada: 1, turno_atual_idx: 0,
      combatants: sortByInitiative(combatants),
    };
    set({ encounter: e });
    persist(e);
  },

  next: () => {
    const e = get().encounter;
    if (!e) return;
    const out = nextTurn(e);
    set({ encounter: out });
    persist(out);
  },

  prev: () => {
    const e = get().encounter;
    if (!e) return;
    const out = prevTurn(e);
    set({ encounter: out });
    persist(out);
  },

  damage: (id, amount) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => applyDamage(c, amount));
    set({ encounter: out });
    persist(out);
  },

  heal: (id, amount) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => applyHeal(c, amount));
    set({ encounter: out });
    persist(out);
  },

  toggleCond: (id, cond) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => toggleCondition(c, cond));
    set({ encounter: out });
    persist(out);
  },

  setIniciativa: (id, value) => {
    const e = get().encounter;
    if (!e) return;
    const updated = mutateCombatant(e, id, (c) => ({ ...c, iniciativa: value }));
    const out = { ...updated, combatants: sortByInitiative(updated.combatants) };
    set({ encounter: out });
    persist(out);
  },

  removeCombatant: (id) => {
    const e = get().encounter;
    if (!e) return;
    const combatants = e.combatants.filter((c) => c.id !== id);
    const idx = Math.min(e.turno_atual_idx, Math.max(0, combatants.length - 1));
    const out = { ...e, combatants, turno_atual_idx: idx };
    set({ encounter: out });
    persist(out);
  },

  endEncounter: () => {
    set({ encounter: null });
    void clearActiveEncounter();
  },

  loadActive: async () => {
    const e = await loadActiveEncounter();
    set({ encounter: e });
  },
}));
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/store/combat.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/store/combat.ts src/store/combat.test.ts
git commit -m "feat: store Zustand do combate com auto-save"
```

---

## Task 13: Componente CombatantCard

**Files:**
- Create: `src/ui/CombatantCard.tsx`
- Test: `src/ui/CombatantCard.test.tsx`

- [ ] **Step 1: Teste que falha**

Create `src/ui/CombatantCard.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CombatantCard } from "./CombatantCard";
import type { Combatant } from "../domain/types";

function c(over: Partial<Combatant> = {}): Combatant {
  return {
    id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m" },
    iniciativa: 12, pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [], ...over,
  };
}

describe("CombatantCard", () => {
  it("mostra nome, iniciativa e PV", () => {
    render(<CombatantCard combatant={c()} ativo={false} onDamage={() => {}} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    expect(screen.getByText("Goblin 1")).toBeInTheDocument();
    expect(screen.getByText("5/9")).toBeInTheDocument();
  });

  it("aplica dano com o valor digitado", () => {
    const onDamage = vi.fn();
    render(<CombatantCard combatant={c()} ativo={false} onDamage={onDamage} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    fireEvent.change(screen.getByLabelText("valor"), { target: { value: "3" } });
    fireEvent.click(screen.getByText("−"));
    expect(onDamage).toHaveBeenCalledWith(3);
  });

  it("mostra badge Inconsciente quando PV é 0", () => {
    render(<CombatantCard combatant={c({ pv_atual: 0 })} ativo={false} onDamage={() => {}} onHeal={() => {}} onToggleCond={() => {}} onRemove={() => {}} />);
    expect(screen.getByText(/Inconsciente/i)).toBeInTheDocument();
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/CombatantCard.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/CombatantCard.tsx`:
```tsx
import { useState } from "react";
import type { Combatant, ConditionTag } from "../domain/types";
import { isDown } from "../domain/combat";
import { CONDICOES_T20 } from "../domain/conditions";

type Props = {
  combatant: Combatant;
  ativo: boolean;
  onDamage: (n: number) => void;
  onHeal: (n: number) => void;
  onToggleCond: (cond: ConditionTag) => void;
  onRemove: () => void;
};

export function CombatantCard({ combatant, ativo, onDamage, onHeal, onToggleCond, onRemove }: Props) {
  const [valor, setValor] = useState(1);
  const c = combatant;
  const temPv = c.pv_atual !== undefined && c.pv_max !== undefined;

  return (
    <div className={ativo ? "card card-ativo" : "card"}>
      <div className="card-head">
        <strong>{c.nome_display}</strong>
        <span className="ini">init {c.iniciativa}</span>
        {c.defesa !== undefined && <span className="def">Def {c.defesa}</span>}
        <button onClick={onRemove} title="remover">✕</button>
      </div>

      {temPv && (
        <div className="pv-row">
          <span className="pv">{c.pv_atual}/{c.pv_max}</span>
          <input
            aria-label="valor" type="number" min={0} value={valor}
            onChange={(e) => setValor(Number(e.target.value) || 0)}
          />
          <button onClick={() => onDamage(valor)}>−</button>
          <button onClick={() => onHeal(valor)}>+</button>
          {isDown(c) && <span className="badge-down">Inconsciente/Morrendo</span>}
        </div>
      )}

      <div className="cond-row">
        {c.condicoes.map((cond) => (
          <button key={cond.nome} className="cond on" onClick={() => onToggleCond(cond)}>
            {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
          </button>
        ))}
        <select
          aria-label="add condição" value=""
          onChange={(e) => e.target.value && onToggleCond({ nome: e.target.value })}
        >
          <option value="">+ condição</option>
          {CONDICOES_T20.map((nome) => (
            <option key={nome} value={nome}>{nome}</option>
          ))}
        </select>
      </div>

      {c.ataques && c.ataques.length > 0 && (
        <ul className="ataques">
          {c.ataques.map((a, i) => (
            <li key={i}><b>{a.nome}</b> {a.texto}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/CombatantCard.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/CombatantCard.tsx src/ui/CombatantCard.test.tsx
git commit -m "feat: CombatantCard (PV, dano/cura, condições)"
```

---

## Task 14: Componente Tracker

**Files:**
- Create: `src/ui/Tracker.tsx`
- Test: `src/ui/Tracker.test.tsx`

- [ ] **Step 1: Teste que falha**

Create `src/ui/Tracker.test.tsx`:
```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Tracker } from "./Tracker";
import { useCombat } from "../store/combat";
import type { Combatant } from "../domain/types";

function c(id: string, ini: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa: ini, pv_atual: 10, pv_max: 10, condicoes: [] };
}

beforeEach(() => useCombat.setState({ encounter: null }));

describe("Tracker", () => {
  it("sem combate mostra empty state", () => {
    render(<Tracker />);
    expect(screen.getByText(/nenhum combate/i)).toBeInTheDocument();
  });

  it("mostra rodada e avança turno no botão Próximo", () => {
    useCombat.getState().startEncounter([c("a", 18), c("b", 5)]);
    render(<Tracker />);
    expect(screen.getByText(/Rodada 1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Próximo/i));
    expect(useCombat.getState().encounter!.turno_atual_idx).toBe(1);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Tracker.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Tracker.tsx`:
```tsx
import { useCombat } from "../store/combat";
import { CombatantCard } from "./CombatantCard";

export function Tracker() {
  const { encounter, next, prev, damage, heal, toggleCond, removeCombatant, endEncounter } =
    useCombat();

  if (!encounter) {
    return <div className="empty">Nenhum combate ativo. Monte um na direita.</div>;
  }

  return (
    <div className="tracker">
      <header className="tracker-head">
        <h2>Rodada {encounter.rodada}</h2>
        <div className="turn-ctl">
          <button onClick={prev}>◀ Anterior</button>
          <button onClick={next}>Próximo ▶</button>
          <button className="end" onClick={endEncounter}>Encerrar</button>
        </div>
      </header>

      <ol className="combatant-list">
        {encounter.combatants.map((c, i) => (
          <li key={c.id}>
            <CombatantCard
              combatant={c}
              ativo={i === encounter.turno_atual_idx}
              onDamage={(n) => damage(c.id, n)}
              onHeal={(n) => heal(c.id, n)}
              onToggleCond={(cond) => toggleCond(c.id, cond)}
              onRemove={() => removeCombatant(c.id)}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Tracker.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Tracker.tsx src/ui/Tracker.test.tsx
git commit -m "feat: Tracker (ordem de iniciativa, turno/rodada)"
```

---

## Task 15: EncounterBuilder

**Files:**
- Create: `src/ui/EncounterBuilder.tsx`
- Test: `src/ui/EncounterBuilder.test.tsx`

- [ ] **Step 1: Teste que falha**

Create `src/ui/EncounterBuilder.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([
    { id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3, ataques: [] },
  ]),
}));

import { EncounterBuilder } from "./EncounterBuilder";
import { useCombat } from "../store/combat";

beforeEach(() => useCombat.setState({ encounter: null }));

describe("EncounterBuilder", () => {
  it("adiciona PJ leve e inicia combate", async () => {
    render(<EncounterBuilder />);
    fireEvent.change(screen.getByLabelText(/nome do pj/i), { target: { value: "Arsenal" } });
    fireEvent.change(screen.getByLabelText(/iniciativa do pj/i), { target: { value: "15" } });
    fireEvent.click(screen.getByText(/adicionar pj/i));
    fireEvent.click(screen.getByText(/iniciar combate/i));
    const e = useCombat.getState().encounter!;
    expect(e.combatants.some((c) => c.nome_display === "Arsenal" && c.iniciativa === 15)).toBe(true);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/EncounterBuilder.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/EncounterBuilder.tsx`:
```tsx
import { useEffect, useState } from "react";
import type { Combatant, Monster } from "../domain/types";
import { spawn } from "../domain/combat";
import { listMonsters } from "../db/bestiary";
import { useCombat } from "../store/combat";

const genId = () => crypto.randomUUID();

export function EncounterBuilder() {
  const [monstros, setMonstros] = useState<Monster[]>([]);
  const [draft, setDraft] = useState<Combatant[]>([]);
  const [pjNome, setPjNome] = useState("");
  const [pjIni, setPjIni] = useState(0);
  const [pjPv, setPjPv] = useState<number | "">("");
  const startEncounter = useCombat((s) => s.startEncounter);

  useEffect(() => {
    listMonsters().then(setMonstros).catch(() => setMonstros([]));
  }, []);

  function addFromBestiary(m: Monster, qtd: number) {
    setDraft((d) => [...d, ...spawn(m, qtd, genId)]);
  }

  function addPj() {
    if (!pjNome.trim()) return;
    const pj: Combatant = {
      id: genId(), nome_display: pjNome.trim(), origem: { tipo: "pj" },
      iniciativa: pjIni, condicoes: [],
      ...(pjPv !== "" ? { pv_atual: pjPv, pv_max: pjPv } : {}),
    };
    setDraft((d) => [...d, pj]);
    setPjNome(""); setPjIni(0); setPjPv("");
  }

  function setIni(id: string, value: number) {
    setDraft((d) => d.map((c) => (c.id === id ? { ...c, iniciativa: value } : c)));
  }

  return (
    <div className="builder">
      <h3>Bestiário</h3>
      <ul>
        {monstros.map((m) => (
          <li key={m.id}>
            {m.nome} (PV {m.pv_max}, Def {m.defesa})
            <button onClick={() => addFromBestiary(m, 1)}>+1</button>
            <button onClick={() => addFromBestiary(m, 3)}>+3</button>
          </li>
        ))}
      </ul>

      <h3>Adicionar PJ</h3>
      <input aria-label="nome do PJ" placeholder="Nome" value={pjNome}
        onChange={(e) => setPjNome(e.target.value)} />
      <input aria-label="iniciativa do PJ" type="number" placeholder="Init" value={pjIni}
        onChange={(e) => setPjIni(Number(e.target.value) || 0)} />
      <input aria-label="pv do PJ" type="number" placeholder="PV (opcional)"
        value={pjPv} onChange={(e) => setPjPv(e.target.value === "" ? "" : Number(e.target.value))} />
      <button onClick={addPj}>Adicionar PJ</button>

      <h3>Combate ({draft.length})</h3>
      <ul>
        {draft.map((c) => (
          <li key={c.id}>
            {c.nome_display}
            <input aria-label={`init ${c.nome_display}`} type="number" value={c.iniciativa}
              onChange={(e) => setIni(c.id, Number(e.target.value) || 0)} />
          </li>
        ))}
      </ul>

      <button disabled={draft.length === 0}
        onClick={() => { startEncounter(draft); setDraft([]); }}>
        Iniciar combate
      </button>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/EncounterBuilder.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/EncounterBuilder.tsx src/ui/EncounterBuilder.test.tsx
git commit -m "feat: EncounterBuilder (bestiário, avulso, pj leve)"
```

---

## Task 16: Bestiary (criar/editar monstros)

**Files:**
- Create: `src/ui/Bestiary.tsx`
- Test: `src/ui/Bestiary.test.tsx`

- [ ] **Step 1: Teste que falha**

Create `src/ui/Bestiary.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const upsert = vi.fn().mockResolvedValue(undefined);
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: (...a: unknown[]) => upsert(...a),
  deleteMonster: vi.fn().mockResolvedValue(undefined),
}));

import { Bestiary } from "./Bestiary";

beforeEach(() => upsert.mockClear());

describe("Bestiary", () => {
  it("cria um monstro pelo formulário", async () => {
    render(<Bestiary />);
    fireEvent.change(screen.getByLabelText(/nome/i), { target: { value: "Orc" } });
    fireEvent.change(screen.getByLabelText(/^pv/i), { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText(/defesa/i), { target: { value: "16" } });
    fireEvent.click(screen.getByText(/salvar monstro/i));
    await waitFor(() =>
      expect(upsert).toHaveBeenCalledWith(
        expect.objectContaining({ nome: "Orc", pv_max: 15, defesa: 16 }),
      ),
    );
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Bestiary.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Bestiary.tsx`:
```tsx
import { useEffect, useState } from "react";
import type { Monster } from "../domain/types";
import { listMonsters, upsertMonster, deleteMonster } from "../db/bestiary";

const genId = () => crypto.randomUUID();

const VAZIO = { nome: "", pv_max: 1, defesa: 10, init_bonus: 0, ataques: "" };

export function Bestiary() {
  const [monstros, setMonstros] = useState<Monster[]>([]);
  const [form, setForm] = useState({ ...VAZIO });

  async function refresh() {
    setMonstros(await listMonsters());
  }
  useEffect(() => { refresh().catch(() => {}); }, []);

  async function salvar() {
    if (!form.nome.trim()) return;
    const ataques = form.ataques
      .split("\n").map((l) => l.trim()).filter(Boolean)
      .map((l) => { const [nome, ...r] = l.split(":"); return { nome: nome.trim(), texto: r.join(":").trim() }; });
    const m: Monster = {
      id: genId(), nome: form.nome.trim(), pv_max: form.pv_max,
      defesa: form.defesa, init_bonus: form.init_bonus, ataques,
    };
    await upsertMonster(m);
    setForm({ ...VAZIO });
    await refresh();
  }

  return (
    <div className="bestiary">
      <h3>Novo monstro</h3>
      <label>Nome <input aria-label="nome" value={form.nome}
        onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
      <label>PV <input aria-label="pv" type="number" value={form.pv_max}
        onChange={(e) => setForm({ ...form, pv_max: Number(e.target.value) || 0 })} /></label>
      <label>Defesa <input aria-label="defesa" type="number" value={form.defesa}
        onChange={(e) => setForm({ ...form, defesa: Number(e.target.value) || 0 })} /></label>
      <label>Init bônus <input aria-label="init bonus" type="number" value={form.init_bonus}
        onChange={(e) => setForm({ ...form, init_bonus: Number(e.target.value) || 0 })} /></label>
      <label>Ataques (um por linha, "Nome: texto")
        <textarea aria-label="ataques" value={form.ataques}
          onChange={(e) => setForm({ ...form, ataques: e.target.value })} /></label>
      <button onClick={salvar}>Salvar monstro</button>

      <h3>Bestiário</h3>
      <ul>
        {monstros.map((m) => (
          <li key={m.id}>
            {m.nome} (PV {m.pv_max}, Def {m.defesa})
            <button onClick={async () => { await deleteMonster(m.id); await refresh(); }}>excluir</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Bestiary.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Bestiary.tsx src/ui/Bestiary.test.tsx
git commit -m "feat: Bestiary (criar/listar/excluir monstros)"
```

---

## Task 17: App shell + restaurar combate no boot

**Files:**
- Modify: `src/App.tsx`
- Create/Modify: `src/App.css`

- [ ] **Step 1: Escrever o shell**

Replace `src/App.tsx`:
```tsx
import { useEffect, useState } from "react";
import { Tracker } from "./ui/Tracker";
import { EncounterBuilder } from "./ui/EncounterBuilder";
import { Bestiary } from "./ui/Bestiary";
import { useCombat } from "./store/combat";
import "./App.css";

type Painel = "builder" | "bestiary";

export default function App() {
  const loadActive = useCombat((s) => s.loadActive);
  const [painel, setPainel] = useState<Painel>("builder");

  useEffect(() => { void loadActive(); }, [loadActive]);

  return (
    <div className="app">
      <section className="painel-esq"><Tracker /></section>
      <section className="painel-dir">
        <nav className="tabs">
          <button className={painel === "builder" ? "on" : ""} onClick={() => setPainel("builder")}>Combate</button>
          <button className={painel === "bestiary" ? "on" : ""} onClick={() => setPainel("bestiary")}>Bestiário</button>
        </nav>
        {painel === "builder" ? <EncounterBuilder /> : <Bestiary />}
      </section>
    </div>
  );
}
```

- [ ] **Step 2: Estilo mínimo de 2 painéis**

Replace `src/App.css`:
```css
.app { display: grid; grid-template-columns: 1fr 360px; height: 100vh; gap: 8px; }
.painel-esq { overflow-y: auto; padding: 12px; }
.painel-dir { overflow-y: auto; padding: 12px; border-left: 1px solid #3a3a3a; }
.tabs button.on { font-weight: bold; }
.card { border: 1px solid #444; border-radius: 8px; padding: 8px; margin-bottom: 8px; }
.card-ativo { border-color: gold; box-shadow: 0 0 0 2px gold inset; }
.card-head { display: flex; gap: 8px; align-items: center; }
.pv-row { display: flex; gap: 6px; align-items: center; margin-top: 6px; }
.badge-down { color: #e55; font-weight: bold; }
.cond-row { display: flex; gap: 4px; flex-wrap: wrap; margin-top: 6px; }
.cond.on { background: #553; }
.empty { opacity: 0.6; padding: 24px; }
```

- [ ] **Step 3: Typecheck + testes + build**

Run: `npx tsc --noEmit && npm run test && npm run build`
Expected: typecheck limpo, todos os testes PASS, build ok.

- [ ] **Step 4: Commit**

```bash
git add src/App.tsx src/App.css
git commit -m "feat: shell 2 painéis + restaurar combate ativo no boot"
```

---

## Task 18: Verificação end-to-end manual

**Files:** nenhum (verificação no app real).

- [ ] **Step 1: Rodar o app**

Run: `npm run tauri dev`
Expected: janela "RPG Battle" abre.

- [ ] **Step 2: Checklist na UI**

- [ ] Aba Bestiário → criar "Goblin" (PV 9, Def 14, init 3, ataque "Adaga: +4, 1d4+1"). Aparece na lista.
- [ ] Aba Combate → `+3` no Goblin (vira Goblin 1..3), adicionar PJ "Arsenal" init 15. Digitar iniciativas dos goblins.
- [ ] `Iniciar combate` → lista ordena decrescente, rodada 1, topo destacado.
- [ ] `Próximo` percorre todos e ao fim vira Rodada 2.
- [ ] Dano: digitar 99 num goblin → trava em 0, badge "Inconsciente/Morrendo".
- [ ] Cura: +5 → sobe sem passar do máximo.
- [ ] Condição: add "Caído" e remover.
- [ ] Remover um combatente.
- [ ] **Fechar o app e reabrir** → combate restaurado onde parou (rodada/turno/PV/condições).

- [ ] **Step 3: Commit final**

```bash
git add -A
git commit -m "chore: verificação e2e do controle de batalha T20" --allow-empty
git push
```

---

## Self-review (preenchido pelo autor do plano)

- **Cobertura do spec:** stack ✓(T1); modelo de dados ✓(T2,T9); ordenar/turnos/dano/condições/spawn ✓(T3–T7); condições T20 ✓(T8); SQLite + persistência do combate ativo ✓(T10,T11); auto-save ✓(T12); UI 2 painéis/cards/builder/bestiário ✓(T13–T17); PV trava em 0 + badge ✓(T5,T13); empate estável ✓(T3); restaurar no boot ✓(T17); edge cases ✓(T5, remove em T12). PM opcional: capturado no tipo/mappers; form de criação omite (YAGNI — adicionar depois se necessário).
- **Placeholders:** nenhum — varredura limpa.
- **Consistência de tipos:** `Combatant`, `Encounter`, `ConditionTag`, `Monster` idênticos entre domain/store/db/ui; assinaturas `spawn(m,count,genId)`, `startEncounter(combatants,nome?)`, `damage(id,n)` consistentes.
