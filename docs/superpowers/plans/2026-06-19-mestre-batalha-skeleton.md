# Mestre de Batalha T20 — Walking Skeleton (C1) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fluxo inteiro do app do mestre, raso e ponta-a-ponta (cadastros → montar → iniciativa → board), na IDV T20, validando a arquitetura de telas. Reusa a lógica de combate testada.

**Architecture:** Estende os tipos existentes (sem renomear, pra não quebrar a suíte). Reusa `domain/combat` e `store/combat` (board). Adiciona `domain/dados` (rolagem pura), tabela `players` + coluna `ficha` JSON nas ameaças, seed de 2–3 ameaças padrão, e `store/app` (máquina de fases). Reconstrói a camada `ui/` do zero com sistema de modal.

**Tech Stack:** Tauri + React + TS + Vite, SQLite via tauri-plugin-sql, Zustand, @fontsource/cinzel, Vitest + Testing Library.

---

## File Structure

| Arquivo | Responsabilidade | Ação |
|---------|------------------|------|
| `src/domain/types.ts` | tipos ricos (Monster+, Player, Combatant+, Habilidade) | modificar |
| `src/domain/dados.ts` | rolagem pura (`rolarD20`, `rolarIniciativa`) | criar |
| `src/domain/dados.test.ts` | testes da rolagem | criar |
| `src/db/client.ts` | schema: coluna `ficha` em monsters + tabela `players` | modificar |
| `src/db/mappers.ts` | mappers ricos de monster + player | modificar |
| `src/db/mappers.test.ts` | round-trip dos mappers | modificar |
| `src/db/players.ts` | CRUD de players | criar |
| `src/db/seed.ts` | seed idempotente de 2–3 ameaças padrão | criar |
| `src/store/app.ts` | máquina de fases + dados + drafts | criar |
| `src/store/app.test.ts` | transições de fase + drafts | criar |
| `src/store/combat.ts` | battle (board) — reusado como está | — |
| `src/ui/Modal.tsx` | overlay reusável | criar |
| `src/ui/Cadastros.tsx` | listas PJ/Ameaça + forms em modal | criar |
| `src/ui/Montar.tsx` | dois menus de seleção + marcador | criar |
| `src/ui/Iniciativa.tsx` | rolar/digitar + prévia + confirmar | criar |
| `src/ui/Board.tsx` | trilha + ficha ativa + lista de ameaças + PJs | criar |
| `src/App.tsx` | shell que troca de fase + restaura batalha | reescrever |
| `src/ui/CombatantCard.tsx`,`Tracker.tsx`,`EncounterBuilder.tsx`,`Bestiary.tsx` (+ testes) | UI antiga | remover |

`domain/combat.ts`, `domain/conditions.ts`, `db/encounter.ts`, `store/combat.ts` ficam intactos. Tema (index.css/App.css/Cinzel) já está na main.

---

### Task 1: Expandir os tipos de domínio

**Files:**
- Modify: `src/domain/types.ts`

- [ ] **Step 1: Substituir `src/domain/types.ts`**

```ts
export type Attack = { nome: string; texto: string };
export type Habilidade = { nome: string; texto: string };

export type Monster = {
  id: string;
  nome: string;
  pv_max: number;
  defesa: number;
  init_bonus: number;
  pm_max?: number;
  ataques: Attack[];
  notas?: string;
  // ficha rica (ameaça completa)
  nd?: string;
  tipo?: string;
  tamanho?: string;
  deslocamento?: string;
  fort?: number;
  ref?: number;
  von?: number;
  imunidades?: string;
  resistencias?: string;
  pericias?: string;
  habilidades?: Habilidade[];
  origem_padrao?: boolean;
};

export type Player = {
  id: string;
  nome: string;
  nivel?: number;
  init_bonus: number;
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  notas?: string;
};

export type ConditionTag = { nome: string; rodadas?: number };

export type CombatantOrigin =
  | { tipo: "bestiary"; monster_id: string }
  | { tipo: "avulso" }
  | { tipo: "pj"; player_id?: string };

export type Combatant = {
  id: string;
  nome_display: string;
  origem: CombatantOrigin;
  iniciativa: number;
  init_bonus?: number;
  marcador?: string;
  pv_atual?: number;
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  habilidades?: Habilidade[];
  deslocamento?: string;
  fort?: number;
  ref?: number;
  von?: number;
  imunidades?: string;
  resistencias?: string;
  pericias?: string;
  tipo?: string;
  tamanho?: string;
  nd?: string;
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

- [ ] **Step 2: Verificar typecheck + suíte (nada quebra; campos só adicionam)**

Run: `npx tsc --noEmit && npx vitest run`
Expected: sem erros; toda a suíte existente PASS (campos novos são opcionais).

- [ ] **Step 3: Commit**

```bash
git add src/domain/types.ts
git commit -m "feat: expandir tipos (ameaça rica, Player, marcador/init_bonus no combatente)"
```

---

### Task 2: Rolagem pura `domain/dados`

**Files:**
- Create: `src/domain/dados.ts`
- Test: `src/domain/dados.test.ts`

- [ ] **Step 1: Teste que falha**

Create `src/domain/dados.test.ts`:
```ts
import { describe, it, expect } from "vitest";
import { rolarD20, rolarIniciativa } from "./dados";

describe("rolarD20", () => {
  it("rng=0 → 1", () => {
    expect(rolarD20(() => 0)).toBe(1);
  });
  it("rng≈1 → 20", () => {
    expect(rolarD20(() => 0.999)).toBe(20);
  });
});

describe("rolarIniciativa", () => {
  it("total = d20 + bônus", () => {
    const r = rolarIniciativa(3, () => 0.999);
    expect(r.d20).toBe(20);
    expect(r.total).toBe(23);
  });
  it("bônus negativo", () => {
    const r = rolarIniciativa(-2, () => 0);
    expect(r.d20).toBe(1);
    expect(r.total).toBe(-1);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/dados.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/domain/dados.ts`:
```ts
export function rolarD20(rng: () => number = Math.random): number {
  return Math.floor(rng() * 20) + 1;
}

export function rolarIniciativa(
  initBonus: number,
  rng: () => number = Math.random,
): { d20: number; total: number } {
  const d20 = rolarD20(rng);
  return { d20, total: d20 + initBonus };
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/dados.test.ts`
Expected: PASS (4 testes).

- [ ] **Step 5: Commit**

```bash
git add src/domain/dados.ts src/domain/dados.test.ts
git commit -m "feat: rolagem pura de d20/iniciativa (RNG injetável)"
```

---

### Task 3: DB — coluna `ficha` em ameaças, tabela `players`, mappers

**Files:**
- Modify: `src/db/client.ts`
- Modify: `src/db/mappers.ts`
- Modify: `src/db/mappers.test.ts`

- [ ] **Step 1: Atualizar o schema**

Em `src/db/client.ts`, substituir a constante `SCHEMA` por:
```ts
const SCHEMA = `
CREATE TABLE IF NOT EXISTS monsters (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  pv_max INTEGER NOT NULL,
  defesa INTEGER NOT NULL,
  init_bonus INTEGER NOT NULL DEFAULT 0,
  pm_max INTEGER,
  ataques TEXT NOT NULL DEFAULT '[]',
  notas TEXT,
  ficha TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  init_bonus INTEGER NOT NULL DEFAULT 0,
  ficha TEXT NOT NULL DEFAULT '{}'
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
```

- [ ] **Step 2: Atualizar o teste dos mappers**

Em `src/db/mappers.test.ts`, substituir o fixture `monster` e adicionar testes de player. O arquivo final:
```ts
import { describe, it, expect } from "vitest";
import { rowToMonster, monsterToRow, rowToEncounter, encounterToRow, rowToPlayer, playerToRow } from "./mappers";
import type { Monster, Encounter, Player } from "../domain/types";

const monster: Monster = {
  id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  pm_max: undefined, ataques: [{ nome: "Adaga", texto: "+4" }], notas: "covarde",
  nd: "1", tipo: "Humanoide", tamanho: "Pequeno", deslocamento: "9m",
  fort: 2, ref: 5, von: 0, imunidades: "veneno", resistencias: "",
  pericias: "Furtividade +8", habilidades: [{ nome: "Faro", texto: "fareja" }],
  origem_padrao: true,
};

describe("monster mappers", () => {
  it("round-trip monster -> row -> monster", () => {
    expect(rowToMonster(monsterToRow(monster))).toEqual(monster);
  });
  it("serializa ataques como JSON na row", () => {
    expect(monsterToRow(monster).ataques).toBe('[{"nome":"Adaga","texto":"+4"}]');
  });
  it("campos ricos vão para a coluna ficha (JSON)", () => {
    const ficha = JSON.parse(monsterToRow(monster).ficha);
    expect(ficha.nd).toBe("1");
    expect(ficha.habilidades).toEqual([{ nome: "Faro", texto: "fareja" }]);
  });
});

const player: Player = {
  id: "p1", nome: "Arsenal", nivel: 3, init_bonus: 5,
  pv_max: 45, defesa: 19, ataques: [{ nome: "Espada", texto: "+8" }], notas: "",
};

describe("player mappers", () => {
  it("round-trip player -> row -> player", () => {
    expect(rowToPlayer(playerToRow(player))).toEqual(player);
  });
});

const encounter: Encounter = {
  id: "e1", nome: "Emboscada", rodada: 2, turno_atual_idx: 1,
  combatants: [
    { id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" },
      iniciativa: 12, init_bonus: 3, marcador: "vermelho 1", pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [{ nome: "Caído" }] },
  ],
};

describe("encounter mappers", () => {
  it("round-trip encounter -> row -> encounter", () => {
    expect(rowToEncounter(encounterToRow(encounter))).toEqual(encounter);
  });
});
```

- [ ] **Step 3: Rodar — deve falhar**

Run: `npx vitest run src/db/mappers.test.ts`
Expected: FAIL (`rowToPlayer`/`playerToRow` inexistentes; ficha não tratada).

- [ ] **Step 4: Implementar mappers**

Substituir `src/db/mappers.ts` por:
```ts
import type { Monster, Encounter, Combatant, Player, Attack, Habilidade } from "../domain/types";

type FichaMonstro = {
  nd?: string; tipo?: string; tamanho?: string; deslocamento?: string;
  fort?: number; ref?: number; von?: number;
  imunidades?: string; resistencias?: string; pericias?: string;
  habilidades?: Habilidade[]; origem_padrao?: boolean;
};

export type MonsterRow = {
  id: string; nome: string; pv_max: number; defesa: number; init_bonus: number;
  pm_max: number | null; ataques: string; notas: string | null; ficha: string;
};

const FICHA_KEYS: (keyof FichaMonstro)[] = [
  "nd", "tipo", "tamanho", "deslocamento", "fort", "ref", "von",
  "imunidades", "resistencias", "pericias", "habilidades", "origem_padrao",
];

export function monsterToRow(m: Monster): MonsterRow {
  const ficha: FichaMonstro = {};
  for (const k of FICHA_KEYS) {
    const v = (m as Record<string, unknown>)[k];
    if (v !== undefined) (ficha as Record<string, unknown>)[k] = v;
  }
  return {
    id: m.id, nome: m.nome, pv_max: m.pv_max, defesa: m.defesa,
    init_bonus: m.init_bonus, pm_max: m.pm_max ?? null,
    ataques: JSON.stringify(m.ataques), notas: m.notas ?? null,
    ficha: JSON.stringify(ficha),
  };
}

export function rowToMonster(r: MonsterRow): Monster {
  const m: Monster = {
    id: r.id, nome: r.nome, pv_max: r.pv_max, defesa: r.defesa,
    init_bonus: r.init_bonus, ataques: JSON.parse(r.ataques) as Attack[],
  };
  if (r.pm_max !== null) m.pm_max = r.pm_max;
  if (r.notas !== null) m.notas = r.notas;
  const ficha = JSON.parse(r.ficha || "{}") as FichaMonstro;
  for (const k of FICHA_KEYS) {
    if (ficha[k] !== undefined) (m as Record<string, unknown>)[k] = ficha[k];
  }
  return m;
}

type FichaPlayer = {
  nivel?: number; pv_max?: number; defesa?: number; ataques?: Attack[]; notas?: string;
};

export type PlayerRow = {
  id: string; nome: string; init_bonus: number; ficha: string;
};

const PLAYER_KEYS: (keyof FichaPlayer)[] = ["nivel", "pv_max", "defesa", "ataques", "notas"];

export function playerToRow(p: Player): PlayerRow {
  const ficha: FichaPlayer = {};
  for (const k of PLAYER_KEYS) {
    const v = (p as Record<string, unknown>)[k];
    if (v !== undefined) (ficha as Record<string, unknown>)[k] = v;
  }
  return { id: p.id, nome: p.nome, init_bonus: p.init_bonus, ficha: JSON.stringify(ficha) };
}

export function rowToPlayer(r: PlayerRow): Player {
  const p: Player = { id: r.id, nome: r.nome, init_bonus: r.init_bonus };
  const ficha = JSON.parse(r.ficha || "{}") as FichaPlayer;
  for (const k of PLAYER_KEYS) {
    if (ficha[k] !== undefined) (p as Record<string, unknown>)[k] = ficha[k];
  }
  return p;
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

- [ ] **Step 5: Rodar — deve passar**

Run: `npx vitest run src/db/mappers.test.ts`
Expected: PASS (monster round-trip + ficha + player + encounter).

- [ ] **Step 6: Verificar typecheck e suíte completa + commit**

Run: `npx tsc --noEmit && npx vitest run`
Expected: sem erros; tudo verde.
```bash
git add src/db/client.ts src/db/mappers.ts src/db/mappers.test.ts
git commit -m "feat: ficha rica em ameaças + tabela e mappers de players"
```

---

### Task 4: CRUD de players + seed de ameaças padrão

**Files:**
- Create: `src/db/players.ts`
- Create: `src/db/seed.ts`
- Modify: `src/db/client.ts`

> `bestiary.ts` (listMonsters/upsertMonster/deleteMonster) já existe e continua válido — só passou a gravar a coluna `ficha` via mapper. Não precisa mudar.

- [ ] **Step 1: CRUD de players**

Create `src/db/players.ts`:
```ts
import { getDb } from "./client";
import { playerToRow, rowToPlayer, type PlayerRow } from "./mappers";
import type { Player } from "../domain/types";

export async function listPlayers(): Promise<Player[]> {
  const db = await getDb();
  const rows = await db.select<PlayerRow[]>("SELECT * FROM players ORDER BY nome");
  return rows.map(rowToPlayer);
}

export async function upsertPlayer(p: Player): Promise<void> {
  const db = await getDb();
  const r = playerToRow(p);
  await db.execute(
    `INSERT INTO players (id, nome, init_bonus, ficha)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT(id) DO UPDATE SET nome=$2, init_bonus=$3, ficha=$4`,
    [r.id, r.nome, r.init_bonus, r.ficha],
  );
}

export async function deletePlayer(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM players WHERE id = $1", [id]);
}
```

- [ ] **Step 2: Seed de ameaças padrão**

Create `src/db/seed.ts`:
```ts
import type { Monster } from "../domain/types";

export const AMEACAS_PADRAO: Monster[] = [
  {
    id: "seed-goblin", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
    ataques: [{ nome: "Adaga", texto: "+4, 1d4+1" }],
    nd: "1/2", tipo: "Humanoide (goblinoide)", tamanho: "Pequeno",
    deslocamento: "9m", fort: 1, ref: 5, von: 0,
    habilidades: [{ nome: "Faro", texto: "Percebe criaturas por olfato a 10m." }],
    origem_padrao: true,
  },
  {
    id: "seed-lobo", nome: "Lobo", pv_max: 13, defesa: 14, init_bonus: 3,
    ataques: [{ nome: "Mordida", texto: "+5, 1d6+2 e derrubar" }],
    nd: "1", tipo: "Animal", tamanho: "Médio",
    deslocamento: "15m", fort: 4, ref: 5, von: 1,
    habilidades: [{ nome: "Matilha", texto: "+1 em ataque por aliado adjacente ao alvo." }],
    origem_padrao: true,
  },
  {
    id: "seed-esqueleto", nome: "Esqueleto", pv_max: 11, defesa: 13, init_bonus: 2,
    ataques: [{ nome: "Espada longa", texto: "+3, 1d8+1" }],
    nd: "1/2", tipo: "Morto-vivo", tamanho: "Médio",
    deslocamento: "9m", fort: 0, ref: 2, von: 2,
    imunidades: "frio, veneno, efeitos mentais",
    habilidades: [{ nome: "Imunidades de morto-vivo", texto: "Imune a sangramento e morte súbita." }],
    origem_padrao: true,
  },
];
```

- [ ] **Step 3: Aplicar o seed no boot (idempotente)**

Em `src/db/client.ts`, importar o seed e os helpers de bestiário e rodar o seed após criar o schema. Substituir o topo e a função `getDb`:
```ts
import Database from "@tauri-apps/plugin-sql";
import { AMEACAS_PADRAO } from "./seed";
import { monsterToRow } from "./mappers";
```
E dentro do IIFE de `getDb`, após `await db.execute(SCHEMA);`, adicionar o seed idempotente antes de `return db;`:
```ts
      for (const m of AMEACAS_PADRAO) {
        const r = monsterToRow(m);
        await db.execute(
          `INSERT INTO monsters (id, nome, pv_max, defesa, init_bonus, pm_max, ataques, notas, ficha)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT(id) DO NOTHING`,
          [r.id, r.nome, r.pv_max, r.defesa, r.init_bonus, r.pm_max, r.ataques, r.notas, r.ficha],
        );
      }
```

- [ ] **Step 4: Verificar typecheck e suíte**

Run: `npx tsc --noEmit && npx vitest run`
Expected: sem erros; suíte verde (módulos novos não têm teste unitário — são exercitados no e2e manual, como os outros de DB).

- [ ] **Step 5: Commit**

```bash
git add src/db/players.ts src/db/seed.ts src/db/client.ts
git commit -m "feat: CRUD de players + seed de ameaças padrão T20"
```

---

### Task 5: Store de fases `store/app`

**Files:**
- Create: `src/store/app.ts`
- Test: `src/store/app.test.ts`

`store/app` orquestra as fases e os drafts; o board continua no `store/combat` (`useCombat`). Ao confirmar a iniciativa, `store/app` chama `useCombat.getState().startEncounter(...)` e vai pra fase `board`.

- [ ] **Step 1: Teste que falha**

Create `src/store/app.test.ts`:
```ts
import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("../db/players", () => ({ listPlayers: vi.fn().mockResolvedValue([]) }));
vi.mock("../db/bestiary", () => ({ listMonsters: vi.fn().mockResolvedValue([]) }));
vi.mock("../db/encounter", () => ({
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadActiveEncounter: vi.fn().mockResolvedValue(null),
  clearActiveEncounter: vi.fn().mockResolvedValue(undefined),
}));

import { useApp } from "./app";
import { useCombat } from "./combat";
import type { Combatant } from "../domain/types";

function comb(id: string, ini: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa: ini, init_bonus: 0, condicoes: [] };
}

beforeEach(() => {
  useApp.setState({ fase: "cadastros", selecionados: [] });
  useCombat.setState({ encounter: null });
});

describe("useApp", () => {
  it("começa em cadastros", () => {
    expect(useApp.getState().fase).toBe("cadastros");
  });

  it("irPara muda a fase", () => {
    useApp.getState().irPara("montar");
    expect(useApp.getState().fase).toBe("montar");
  });

  it("adicionar/remover combatente no draft", () => {
    useApp.getState().adicionarSelecionado(comb("a", 10));
    expect(useApp.getState().selecionados).toHaveLength(1);
    useApp.getState().removerSelecionado("a");
    expect(useApp.getState().selecionados).toHaveLength(0);
  });

  it("setIniciativaDraft ajusta o valor de um selecionado", () => {
    useApp.getState().adicionarSelecionado(comb("a", 0));
    useApp.getState().setIniciativaDraft("a", 17);
    expect(useApp.getState().selecionados[0].iniciativa).toBe(17);
  });

  it("confirmarIniciativa inicia o combate e vai pro board", () => {
    useApp.getState().adicionarSelecionado(comb("a", 5));
    useApp.getState().adicionarSelecionado(comb("b", 18));
    useApp.getState().confirmarIniciativa();
    expect(useApp.getState().fase).toBe("board");
    expect(useCombat.getState().encounter!.combatants.map((c) => c.id)).toEqual(["b", "a"]);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/store/app.test.ts`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/store/app.ts`:
```ts
import { create } from "zustand";
import type { Combatant, Monster, Player } from "../domain/types";
import { listPlayers } from "../db/players";
import { listMonsters } from "../db/bestiary";
import { useCombat } from "./combat";

export type Fase = "cadastros" | "montar" | "iniciativa" | "board";

type AppState = {
  fase: Fase;
  players: Player[];
  ameacas: Monster[];
  selecionados: Combatant[];
  irPara: (fase: Fase) => void;
  carregarCadastros: () => Promise<void>;
  adicionarSelecionado: (c: Combatant) => void;
  removerSelecionado: (id: string) => void;
  setMarcador: (id: string, marcador: string) => void;
  setIniciativaDraft: (id: string, value: number) => void;
  confirmarIniciativa: () => void;
  novaBatalha: () => void;
};

export const useApp = create<AppState>((set, get) => ({
  fase: "cadastros",
  players: [],
  ameacas: [],
  selecionados: [],

  irPara: (fase) => set({ fase }),

  carregarCadastros: async () => {
    const [players, ameacas] = await Promise.all([listPlayers(), listMonsters()]);
    set({ players, ameacas });
  },

  adicionarSelecionado: (c) => set({ selecionados: [...get().selecionados, c] }),

  removerSelecionado: (id) =>
    set({ selecionados: get().selecionados.filter((c) => c.id !== id) }),

  setMarcador: (id, marcador) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, marcador } : c)) }),

  setIniciativaDraft: (id, value) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, iniciativa: value } : c)) }),

  confirmarIniciativa: () => {
    useCombat.getState().startEncounter(get().selecionados);
    set({ fase: "board" });
  },

  novaBatalha: () => {
    useCombat.getState().endEncounter();
    set({ fase: "cadastros", selecionados: [] });
  },
}));
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/store/app.test.ts`
Expected: PASS (5 testes).

- [ ] **Step 5: Verificar typecheck + suíte + commit**

Run: `npx tsc --noEmit && npx vitest run`
Expected: sem erros; tudo verde.
```bash
git add src/store/app.ts src/store/app.test.ts
git commit -m "feat: store de fases (cadastros/montar/iniciativa/board) + drafts"
```

---

### Task 6: Conversões puras ameaça/PJ → combatente

**Files:**
- Modify: `src/domain/combat.ts`
- Test: `src/domain/combat.test.ts`

Estende `spawn` para copiar `init_bonus` e a ficha rica (snapshot p/ o board), e adiciona `pjParaCombatente`.

- [ ] **Step 1: Testes que falham (append em `src/domain/combat.test.ts`)**

```ts
import { pjParaCombatente } from "./combat";
import type { Player } from "./types";

describe("spawn (ficha rica)", () => {
  it("copia init_bonus e campos ricos da ameaça", () => {
    const m = {
      id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
      ataques: [{ nome: "Adaga", texto: "+4" }],
      deslocamento: "9m", habilidades: [{ nome: "Faro", texto: "fareja" }],
    };
    const [c] = spawn(m, 1, () => "id");
    expect(c.init_bonus).toBe(3);
    expect(c.deslocamento).toBe("9m");
    expect(c.habilidades).toEqual([{ nome: "Faro", texto: "fareja" }]);
  });
});

describe("pjParaCombatente", () => {
  const pj: Player = { id: "p1", nome: "Arsenal", init_bonus: 5, pv_max: 45, defesa: 19 };
  it("vira combatente com origem pj e PV cheio", () => {
    const c = pjParaCombatente(pj, () => "cid");
    expect(c.origem).toEqual({ tipo: "pj", player_id: "p1" });
    expect(c.nome_display).toBe("Arsenal");
    expect(c.init_bonus).toBe(5);
    expect(c.pv_atual).toBe(45);
    expect(c.pv_max).toBe(45);
    expect(c.iniciativa).toBe(0);
  });
});
```

Garanta que `spawn` e `Player` estejam no import de `./combat`/`./types` já presente no topo do arquivo de teste (mesclar nos imports existentes, sem duplicar linha).

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: FAIL (`pjParaCombatente` inexistente; `spawn` ainda não copia campos ricos).

- [ ] **Step 3: Implementar (em `src/domain/combat.ts`)**

Garanta `Player` no import de `./types` no topo (mesclar). Substituir a função `spawn` existente por:
```ts
export function spawn(m: Monster, count: number, genId: () => string): Combatant[] {
  return Array.from({ length: count }, (_, i) => ({
    id: genId(),
    nome_display: count === 1 ? m.nome : `${m.nome} ${i + 1}`,
    origem: { tipo: "bestiary", monster_id: m.id },
    iniciativa: 0,
    init_bonus: m.init_bonus,
    pv_atual: m.pv_max,
    pv_max: m.pv_max,
    defesa: m.defesa,
    ataques: m.ataques,
    habilidades: m.habilidades,
    deslocamento: m.deslocamento,
    fort: m.fort,
    ref: m.ref,
    von: m.von,
    imunidades: m.imunidades,
    resistencias: m.resistencias,
    pericias: m.pericias,
    tipo: m.tipo,
    tamanho: m.tamanho,
    nd: m.nd,
    condicoes: [],
  }));
}

export function pjParaCombatente(p: Player, genId: () => string): Combatant {
  return {
    id: genId(),
    nome_display: p.nome,
    origem: { tipo: "pj", player_id: p.id },
    iniciativa: 0,
    init_bonus: p.init_bonus,
    pv_atual: p.pv_max,
    pv_max: p.pv_max,
    defesa: p.defesa,
    ataques: p.ataques,
    condicoes: [],
  };
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/domain/combat.test.ts`
Expected: PASS (incluindo os 2 novos describes; os antigos seguem verdes — usam asserts por campo).

- [ ] **Step 5: Verificar suíte + commit**

Run: `npx tsc --noEmit && npx vitest run`
```bash
git add src/domain/combat.ts src/domain/combat.test.ts
git commit -m "feat: spawn copia ficha rica + pjParaCombatente"
```

---

### Task 7: `<Modal>` reusável

**Files:**
- Create: `src/ui/Modal.tsx`
- Test: `src/ui/Modal.test.tsx`
- Modify: `src/App.css` (append do estilo do modal)

- [ ] **Step 1: Teste que falha**

Create `src/ui/Modal.test.tsx`:
```tsx
import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("mostra título e conteúdo", () => {
    render(<Modal titulo="Novo PJ" onFechar={() => {}}><p>corpo</p></Modal>);
    expect(screen.getByText("Novo PJ")).toBeInTheDocument();
    expect(screen.getByText("corpo")).toBeInTheDocument();
  });
  it("fechar chama onFechar", () => {
    const onFechar = vi.fn();
    render(<Modal titulo="X" onFechar={onFechar}><p>c</p></Modal>);
    fireEvent.click(screen.getByLabelText("fechar"));
    expect(onFechar).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Modal.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Modal.tsx`:
```tsx
import type { ReactNode } from "react";

type Props = { titulo: string; onFechar: () => void; children: ReactNode };

export function Modal({ titulo, onFechar, children }: Props) {
  return (
    <div className="modal-backdrop" onClick={onFechar}>
      <div className="modal-painel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{titulo}</h3>
          <button aria-label="fechar" onClick={onFechar}>✕</button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  );
}
```

Append em `src/App.css`:
```css
.modal-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 50;
  padding: 16px;
}
.modal-painel {
  width: 100%;
  max-width: 520px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--cor-superficie-2);
  border: 2px solid var(--ouro);
  border-radius: var(--raio-card);
}
.modal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 2px solid var(--rubi);
}
.modal-head h3 {
  font-size: 18px;
  color: var(--ouro);
}
.modal-head button {
  height: 36px;
  width: 36px;
  background: var(--cor-superficie);
  color: var(--cor-texto-suave);
  border: 1px solid var(--cor-borda-forte);
  border-radius: var(--raio);
  cursor: pointer;
}
.modal-corpo {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Modal.test.tsx`
Expected: PASS (2 testes).

- [ ] **Step 5: Commit**

```bash
git add src/ui/Modal.tsx src/ui/Modal.test.tsx src/App.css
git commit -m "feat: componente Modal reusável (overlay)"
```

---

### Task 8: Shell `App.tsx` por fase

**Files:**
- Modify: `src/App.tsx` (reescrever)

> Sem teste unitário (é o shell; exercitado pelo e2e manual). As fases têm testes próprios.

- [ ] **Step 1: Reescrever `src/App.tsx`**

```tsx
import { useEffect } from "react";
import { useApp } from "./store/app";
import { useCombat } from "./store/combat";
import { Cadastros } from "./ui/Cadastros";
import { Montar } from "./ui/Montar";
import { Iniciativa } from "./ui/Iniciativa";
import { Board } from "./ui/Board";
import "./App.css";

export default function App() {
  const fase = useApp((s) => s.fase);
  const carregarCadastros = useApp((s) => s.carregarCadastros);
  const irPara = useApp((s) => s.irPara);
  const loadActive = useCombat((s) => s.loadActive);

  useEffect(() => {
    carregarCadastros().catch(() => {});
    loadActive()
      .then(() => {
        if (useCombat.getState().encounter) irPara("board");
      })
      .catch(() => {});
  }, [carregarCadastros, loadActive, irPara]);

  return (
    <div style={{ height: "100vh", overflowY: "auto", padding: 16 }}>
      {fase === "cadastros" && <Cadastros />}
      {fase === "montar" && <Montar />}
      {fase === "iniciativa" && <Iniciativa />}
      {fase === "board" && <Board />}
    </div>
  );
}
```

> Nota: `Cadastros`, `Montar`, `Iniciativa`, `Board` ainda não existem neste ponto — `tsc`/build vão falhar até a Task 11. **Não rode o build aqui**; o commit é só do shell. A suíte de testes (vitest) não importa `App.tsx`, então segue verde.

- [ ] **Step 2: Commit (sem build ainda)**

```bash
git add src/App.tsx
git commit -m "feat: shell por fase (cadastros/montar/iniciativa/board)"
```

---

### Task 9: Fase Cadastros + forms em modal

**Files:**
- Create: `src/ui/Cadastros.tsx`
- Test: `src/ui/Cadastros.test.tsx`

Lista PJs e Ameaças (cards com nome) e abre **modal** para criar. Forms mínimos (skeleton): PJ = nome, Des (init), PV, Defesa; Ameaça = nome, PV, Defesa, Des, ND, tipo, deslocamento, ataques (uma por linha "Nome: texto"), habilidades (idem).

- [ ] **Step 1: Teste que falha**

Create `src/ui/Cadastros.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const upsertPlayer = vi.fn().mockResolvedValue(undefined);
vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
  upsertPlayer: (...a: unknown[]) => upsertPlayer(...a),
  deletePlayer: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: vi.fn().mockResolvedValue(undefined),
  deleteMonster: vi.fn().mockResolvedValue(undefined),
}));

import { Cadastros } from "./Cadastros";

beforeEach(() => upsertPlayer.mockClear());

describe("Cadastros", () => {
  it("cria um PJ pelo modal", async () => {
    render(<Cadastros />);
    fireEvent.click(screen.getByText(/novo personagem/i));
    fireEvent.change(screen.getByLabelText(/nome do pj/i), { target: { value: "Davi" } });
    fireEvent.change(screen.getByLabelText(/des do pj/i), { target: { value: "5" } });
    fireEvent.click(screen.getByText(/salvar pj/i));
    await waitFor(() =>
      expect(upsertPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ nome: "Davi", init_bonus: 5 }),
      ),
    );
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Cadastros.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Cadastros.tsx`:
```tsx
import { useState } from "react";
import type { Player, Monster, Attack, Habilidade } from "../domain/types";
import { upsertPlayer } from "../db/players";
import { upsertMonster } from "../db/bestiary";
import { useApp } from "../store/app";
import { Modal } from "./Modal";

const genId = () => crypto.randomUUID();

function parseLinhas(txt: string): { nome: string; texto: string }[] {
  return txt
    .split("\n").map((l) => l.trim()).filter(Boolean)
    .map((l) => { const [nome, ...r] = l.split(":"); return { nome: nome.trim(), texto: r.join(":").trim() }; });
}

export function Cadastros() {
  const { players, ameacas, carregarCadastros, irPara } = useApp();
  const [modal, setModal] = useState<null | "pj" | "ameaca">(null);

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Cadastros</h2>
        <div className="turn-ctl">
          <button onClick={() => irPara("montar")}>Montar batalha ▶</button>
        </div>
      </div>

      <h3>Personagens</h3>
      <button onClick={() => setModal("pj")}>+ Novo personagem</button>
      <ul>
        {players.length === 0 && <li className="empty">Nenhum PJ cadastrado.</li>}
        {players.map((p) => (
          <li key={p.id}>{p.nome} <span className="ini">Des +{p.init_bonus}</span></li>
        ))}
      </ul>

      <h3>Ameaças</h3>
      <button onClick={() => setModal("ameaca")}>+ Nova ameaça</button>
      <ul>
        {ameacas.length === 0 && <li className="empty">Nenhuma ameaça cadastrada.</li>}
        {ameacas.map((m) => (
          <li key={m.id}>{m.nome} <span className="ini">{m.nd ? `ND ${m.nd}` : ""}</span></li>
        ))}
      </ul>

      {modal === "pj" && (
        <Modal titulo="Novo personagem" onFechar={() => setModal(null)}>
          <PjForm onSalvar={async (p) => { await upsertPlayer(p); await carregarCadastros(); setModal(null); }} />
        </Modal>
      )}
      {modal === "ameaca" && (
        <Modal titulo="Nova ameaça" onFechar={() => setModal(null)}>
          <AmeacaForm onSalvar={async (m) => { await upsertMonster(m); await carregarCadastros(); setModal(null); }} />
        </Modal>
      )}
    </div>
  );
}

function PjForm({ onSalvar }: { onSalvar: (p: Player) => void }) {
  const [nome, setNome] = useState("");
  const [des, setDes] = useState(0);
  const [pv, setPv] = useState<number | "">("");
  const [defesa, setDefesa] = useState<number | "">("");
  return (
    <div className="bestiary">
      <label>Nome <input aria-label="nome do PJ" value={nome} onChange={(e) => setNome(e.target.value)} /></label>
      <label>Des (iniciativa) <input aria-label="des do PJ" type="number" value={des} onChange={(e) => setDes(Number(e.target.value) || 0)} /></label>
      <label>PV <input aria-label="pv do PJ" type="number" value={pv} onChange={(e) => setPv(e.target.value === "" ? "" : Number(e.target.value))} /></label>
      <label>Defesa <input aria-label="defesa do PJ" type="number" value={defesa} onChange={(e) => setDefesa(e.target.value === "" ? "" : Number(e.target.value))} /></label>
      <button onClick={() => {
        if (!nome.trim()) return;
        const p: Player = {
          id: genId(), nome: nome.trim(), init_bonus: des,
          ...(pv !== "" ? { pv_max: pv } : {}),
          ...(defesa !== "" ? { defesa } : {}),
        };
        onSalvar(p);
      }}>Salvar PJ</button>
    </div>
  );
}

function AmeacaForm({ onSalvar }: { onSalvar: (m: Monster) => void }) {
  const [f, setF] = useState({ nome: "", pv: 1, defesa: 10, des: 0, nd: "", tipo: "", desloc: "", ataques: "", habilidades: "" });
  const up = (k: string, v: unknown) => setF({ ...f, [k]: v });
  return (
    <div className="bestiary">
      <label>Nome <input aria-label="nome da ameaça" value={f.nome} onChange={(e) => up("nome", e.target.value)} /></label>
      <label>PV <input aria-label="pv da ameaça" type="number" value={f.pv} onChange={(e) => up("pv", Number(e.target.value) || 0)} /></label>
      <label>Defesa <input aria-label="defesa da ameaça" type="number" value={f.defesa} onChange={(e) => up("defesa", Number(e.target.value) || 0)} /></label>
      <label>Des (iniciativa) <input aria-label="des da ameaça" type="number" value={f.des} onChange={(e) => up("des", Number(e.target.value) || 0)} /></label>
      <label>ND <input aria-label="nd da ameaça" value={f.nd} onChange={(e) => up("nd", e.target.value)} /></label>
      <label>Tipo <input aria-label="tipo da ameaça" value={f.tipo} onChange={(e) => up("tipo", e.target.value)} /></label>
      <label>Deslocamento <input aria-label="deslocamento da ameaça" value={f.desloc} onChange={(e) => up("desloc", e.target.value)} /></label>
      <label>Ataques (um por linha: rótulo / descrição) <textarea aria-label="ataques da ameaça" value={f.ataques} onChange={(e) => up("ataques", e.target.value)} /></label>
      <label>Habilidades (uma por linha: rótulo / descrição) <textarea aria-label="habilidades da ameaça" value={f.habilidades} onChange={(e) => up("habilidades", e.target.value)} /></label>
      <button onClick={() => {
        if (!f.nome.trim()) return;
        const ataques: Attack[] = parseLinhas(f.ataques);
        const habilidades: Habilidade[] = parseLinhas(f.habilidades);
        const m: Monster = {
          id: genId(), nome: f.nome.trim(), pv_max: f.pv, defesa: f.defesa, init_bonus: f.des,
          ataques, habilidades,
          ...(f.nd ? { nd: f.nd } : {}),
          ...(f.tipo ? { tipo: f.tipo } : {}),
          ...(f.desloc ? { deslocamento: f.desloc } : {}),
        };
        onSalvar(m);
      }}>Salvar ameaça</button>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Cadastros.test.tsx`
Expected: PASS.

- [ ] **Step 5: Verificar typecheck + commit** (build ainda não — faltam Montar/Iniciativa/Board)

Run: `npx vitest run` (suíte verde)
```bash
git add src/ui/Cadastros.tsx src/ui/Cadastros.test.tsx
git commit -m "feat: fase Cadastros (PJ/ameaça via modal)"
```

---

### Task 10: Fase Montar (seleção + marcador)

**Files:**
- Create: `src/ui/Montar.tsx`
- Test: `src/ui/Montar.test.tsx`

Dois menus (PJs / Ameaças). Clicar adiciona ao draft (`useApp.adicionarSelecionado`). Ameaça aceita quantidade (gera "Nome 1..N" via `spawn`). PJ via `pjParaCombatente`. Cada selecionado mostra input de **marcador** e botão remover. Botão **Iniciativa**.

- [ ] **Step 1: Teste que falha**

Create `src/ui/Montar.test.tsx`:
```tsx
import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Montar } from "./Montar";
import { useApp } from "../store/app";

beforeEach(() => {
  useApp.setState({
    fase: "montar",
    selecionados: [],
    players: [{ id: "p1", nome: "Davi", init_bonus: 5, pv_max: 40, defesa: 22 }],
    ameacas: [{ id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3, ataques: [] }],
  });
});

describe("Montar", () => {
  it("adiciona PJ ao draft", () => {
    render(<Montar />);
    fireEvent.click(screen.getByText(/adicionar Davi/i));
    expect(useApp.getState().selecionados).toHaveLength(1);
  });
  it("vai pra iniciativa", () => {
    useApp.getState().adicionarSelecionado({ id: "c1", nome_display: "Davi", origem: { tipo: "pj" }, iniciativa: 0, condicoes: [] });
    render(<Montar />);
    fireEvent.click(screen.getByText(/iniciativa/i));
    expect(useApp.getState().fase).toBe("iniciativa");
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Montar.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Montar.tsx`:
```tsx
import { useState } from "react";
import { useApp } from "../store/app";
import { spawn, pjParaCombatente } from "../domain/combat";

const genId = () => crypto.randomUUID();

export function Montar() {
  const { players, ameacas, selecionados, adicionarSelecionado, removerSelecionado, setMarcador, irPara } = useApp();
  const [qtd, setQtd] = useState<Record<string, number>>({});

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Montar batalha</h2>
        <div className="turn-ctl">
          <button className="end" onClick={() => irPara("cadastros")}>◀ Cadastros</button>
          <button disabled={selecionados.length === 0} onClick={() => irPara("iniciativa")}>Iniciativa ▶</button>
        </div>
      </div>

      <div className="app" style={{ height: "auto", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <h3>Personagens</h3>
          <ul>
            {players.map((p) => (
              <li key={p.id}>
                {p.nome}
                <button onClick={() => adicionarSelecionado(pjParaCombatente(p, genId))}>adicionar {p.nome}</button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Ameaças</h3>
          <ul>
            {ameacas.map((m) => (
              <li key={m.id}>
                {m.nome}
                <input aria-label={`qtd ${m.nome}`} type="number" min={1} value={qtd[m.id] ?? 1}
                  onChange={(e) => setQtd({ ...qtd, [m.id]: Math.max(1, Number(e.target.value) || 1) })} style={{ width: 64 }} />
                <button onClick={() => spawn(m, qtd[m.id] ?? 1, genId).forEach(adicionarSelecionado)}>adicionar {m.nome}</button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3>Na batalha ({selecionados.length})</h3>
      <ul>
        {selecionados.map((c) => (
          <li key={c.id}>
            {c.nome_display}
            <input aria-label={`marcador ${c.id}`} placeholder="miniatura" value={c.marcador ?? ""}
              onChange={(e) => setMarcador(c.id, e.target.value)} style={{ width: 120 }} />
            <button onClick={() => removerSelecionado(c.id)}>remover</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Montar.test.tsx`
Expected: PASS (2 testes).

- [ ] **Step 5: Commit**

```bash
git add src/ui/Montar.tsx src/ui/Montar.test.tsx
git commit -m "feat: fase Montar (seleção de PJ/ameaça + marcador)"
```

---

### Task 11: Fase Iniciativa (rolar/digitar + confirmar)

**Files:**
- Create: `src/ui/Iniciativa.tsx`
- Test: `src/ui/Iniciativa.test.tsx`

- [ ] **Step 1: Teste que falha**

Create `src/ui/Iniciativa.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../db/encounter", () => ({
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadActiveEncounter: vi.fn().mockResolvedValue(null),
  clearActiveEncounter: vi.fn().mockResolvedValue(undefined),
}));

import { Iniciativa } from "./Iniciativa";
import { useApp } from "../store/app";
import { useCombat } from "../store/combat";

beforeEach(() => {
  useCombat.setState({ encounter: null });
  useApp.setState({
    fase: "iniciativa",
    selecionados: [
      { id: "a", nome_display: "Davi", origem: { tipo: "pj" }, iniciativa: 0, init_bonus: 5, condicoes: [] },
      { id: "b", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" }, iniciativa: 0, init_bonus: 3, condicoes: [] },
    ],
  });
});

describe("Iniciativa", () => {
  it("digitar total e confirmar inicia o combate e vai pro board", () => {
    render(<Iniciativa />);
    fireEvent.change(screen.getByLabelText(/iniciativa a/i), { target: { value: "18" } });
    fireEvent.change(screen.getByLabelText(/iniciativa b/i), { target: { value: "9" } });
    fireEvent.click(screen.getByText(/confirmar/i));
    expect(useApp.getState().fase).toBe("board");
    expect(useCombat.getState().encounter!.combatants[0].id).toBe("a");
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Iniciativa.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Iniciativa.tsx`:
```tsx
import { useApp } from "../store/app";
import { rolarIniciativa } from "../domain/dados";
import { sortByInitiative } from "../domain/combat";

export function Iniciativa() {
  const { selecionados, setIniciativaDraft, confirmarIniciativa, irPara } = useApp();

  function rolar(id: string, bonus: number) {
    setIniciativaDraft(id, rolarIniciativa(bonus).total);
  }
  function rolarAmeacas() {
    for (const c of selecionados) {
      if (c.origem.tipo !== "pj") rolar(c.id, c.init_bonus ?? 0);
    }
  }

  const ordem = sortByInitiative(selecionados);

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Iniciativa</h2>
        <div className="turn-ctl">
          <button className="end" onClick={() => irPara("montar")}>◀ Montar</button>
          <button onClick={rolarAmeacas}>🎲 Rolar ameaças</button>
        </div>
      </div>

      <ul>
        {selecionados.map((c) => (
          <li key={c.id}>
            {c.nome_display} <span className="ini">Des {(c.init_bonus ?? 0) >= 0 ? "+" : ""}{c.init_bonus ?? 0}</span>
            <input aria-label={`iniciativa ${c.id}`} type="number" value={c.iniciativa || ""}
              onChange={(e) => setIniciativaDraft(c.id, Number(e.target.value) || 0)} style={{ width: 72 }} />
            <button onClick={() => rolar(c.id, c.init_bonus ?? 0)}>🎲</button>
          </li>
        ))}
      </ul>

      <h3>Ordem</h3>
      <div className="cond-row">
        {ordem.map((c, i) => (
          <span key={c.id} className="cond on">{i + 1}. {c.nome_display} {c.iniciativa || "—"}</span>
        ))}
      </div>

      <button disabled={selecionados.length === 0} onClick={confirmarIniciativa}>Confirmar e ir pro board ▶</button>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Iniciativa.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Iniciativa.tsx src/ui/Iniciativa.test.tsx
git commit -m "feat: fase Iniciativa (rolar no app ou digitar + ordem)"
```

---

### Task 12: Board do mestre

**Files:**
- Create: `src/ui/Board.tsx`
- Test: `src/ui/Board.test.tsx`

Topo: rodada + Próximo/Anterior + Nova batalha + trilha de iniciativa. Centro: ficha completa do combatente do turno. Sempre: lista de todas as ameaças (compacta, com marcador + dano/cura). Lateral: PJs em cards menores. Reusa `useCombat`.

- [ ] **Step 1: Teste que falha**

Create `src/ui/Board.test.tsx`:
```tsx
import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../db/encounter", () => ({
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadActiveEncounter: vi.fn().mockResolvedValue(null),
  clearActiveEncounter: vi.fn().mockResolvedValue(undefined),
}));

import { Board } from "./Board";
import { useCombat } from "../store/combat";

beforeEach(() => {
  useCombat.setState({ encounter: null });
  useCombat.getState().startEncounter([
    { id: "a", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" }, iniciativa: 18, init_bonus: 3, pv_atual: 9, pv_max: 9, defesa: 14, condicoes: [] },
    { id: "b", nome_display: "Davi", origem: { tipo: "pj" }, iniciativa: 9, init_bonus: 5, pv_atual: 40, pv_max: 40, defesa: 22, condicoes: [] },
  ]);
});

describe("Board", () => {
  it("mostra a rodada e avança o turno", () => {
    render(<Board />);
    expect(screen.getByText(/Rodada 1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Próximo/i));
    expect(useCombat.getState().encounter!.turno_atual_idx).toBe(1);
  });
});
```

- [ ] **Step 2: Rodar — deve falhar**

Run: `npx vitest run src/ui/Board.test.tsx`
Expected: FAIL (módulo inexistente).

- [ ] **Step 3: Implementar**

Create `src/ui/Board.tsx`:
```tsx
import { useState } from "react";
import type { Combatant } from "../domain/types";
import { useCombat } from "../store/combat";
import { useApp } from "../store/app";
import { isDown } from "../domain/combat";
import { pvPercent } from "../domain/ui";
import { CONDICOES_T20 } from "../domain/conditions";

export function Board() {
  const { encounter, next, prev, damage, heal, toggleCond, removeCombatant } = useCombat();
  const novaBatalha = useApp((s) => s.novaBatalha);

  if (!encounter) return <div className="empty">Nenhuma batalha ativa.</div>;
  const atual = encounter.combatants[encounter.turno_atual_idx];
  const ameacas = encounter.combatants.filter((c) => c.origem.tipo !== "pj");
  const pjs = encounter.combatants.filter((c) => c.origem.tipo === "pj");

  return (
    <div>
      <div className="tracker-head">
        <h2>Rodada {encounter.rodada}</h2>
        <div className="turn-ctl">
          <button onClick={prev}>◀ Anterior</button>
          <button onClick={next}>Próximo ▶</button>
          <button className="end" onClick={novaBatalha}>Nova batalha</button>
        </div>
      </div>

      <div className="cond-row">
        {encounter.combatants.map((c, i) => (
          <span key={c.id} className={i === encounter.turno_atual_idx ? "cond on" : "cond"} style={{ border: "1px solid var(--cor-borda)" }}>
            {c.nome_display} {c.iniciativa}
          </span>
        ))}
      </div>

      <div className="app" style={{ height: "auto", gridTemplateColumns: "1fr 260px", gap: 16, marginTop: 16 }}>
        <div>
          {atual && <FichaAtual c={atual} onDamage={(n) => damage(atual.id, n)} onHeal={(n) => heal(atual.id, n)} onToggleCond={(nome) => toggleCond(atual.id, { nome })} onRemove={() => removeCombatant(atual.id)} />}

          <h3 style={{ marginTop: 16 }}>Ameaças</h3>
          <ul className="combatant-list">
            {ameacas.map((c) => (
              <li key={c.id} className="card">
                <div className="card-head">
                  <strong>{c.nome_display}</strong>
                  {c.marcador && <span className="ini">{c.marcador}</span>}
                  <span className="ini">{c.pv_atual}/{c.pv_max}</span>
                </div>
                {c.pv_atual !== undefined && c.pv_max !== undefined && (
                  <div className="pv-row">
                    <div className="pv-bar"><div className="pv-bar-fill" style={{ width: `${pvPercent(c.pv_atual, c.pv_max)}%` }} /></div>
                    <button className="btn-dano" onClick={() => damage(c.id, 1)}>−</button>
                    <button className="btn-cura" onClick={() => heal(c.id, 1)}>+</button>
                    {isDown(c) && <span className="badge-down">Inconsciente</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Jogadores</h3>
          <ul className="combatant-list">
            {pjs.map((c) => (
              <li key={c.id} className="card">
                <div className="card-head"><strong>{c.nome_display}</strong></div>
                <div className="pv">PV {c.pv_atual ?? "—"}/{c.pv_max ?? "—"} · Def {c.defesa ?? "—"}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FichaAtual({ c, onDamage, onHeal, onToggleCond, onRemove }: {
  c: Combatant; onDamage: (n: number) => void; onHeal: (n: number) => void; onToggleCond: (nome: string) => void; onRemove: () => void;
}) {
  const [valor, setValor] = useState(1);
  const [condOpen, setCondOpen] = useState(false);
  const temPv = c.pv_atual !== undefined && c.pv_max !== undefined;
  const disponiveis = CONDICOES_T20.filter((n) => !c.condicoes.some((x) => x.nome === n));

  return (
    <div className="card card-ativo">
      <div className="card-head">
        <strong>{c.nome_display}</strong>
        {c.marcador && <span className="ini">{c.marcador}</span>}
        {c.nd && <span className="def">ND {c.nd}</span>}
        <button onClick={onRemove} title="remover">✕</button>
      </div>

      {temPv && (
        <div className="pv-row">
          <span className="pv">{c.pv_atual}/{c.pv_max}</span>
          <div className="pv-bar"><div className="pv-bar-fill" style={{ width: `${pvPercent(c.pv_atual!, c.pv_max!)}%` }} /></div>
          <input aria-label="valor" type="number" min={0} value={valor} onChange={(e) => setValor(Number(e.target.value) || 0)} />
          <button className="btn-dano" onClick={() => onDamage(valor)}>−</button>
          <button className="btn-cura" onClick={() => onHeal(valor)}>+</button>
          {isDown(c) && <span className="badge-down">Inconsciente/Morrendo</span>}
        </div>
      )}

      <div className="ataques">
        {c.defesa !== undefined && <span className="def" style={{ marginRight: 12 }}>Defesa {c.defesa}</span>}
        {c.fort !== undefined && <span className="def" style={{ marginRight: 12 }}>Fort +{c.fort}</span>}
        {c.ref !== undefined && <span className="def" style={{ marginRight: 12 }}>Ref +{c.ref}</span>}
        {c.von !== undefined && <span className="def" style={{ marginRight: 12 }}>Von +{c.von}</span>}
        {c.deslocamento && <span className="def">Desloc {c.deslocamento}</span>}
      </div>

      {c.ataques && c.ataques.length > 0 && (
        <ul className="ataques">
          {c.ataques.map((a, i) => (<li key={i}><b>{a.nome}</b> {a.texto}</li>))}
        </ul>
      )}
      {c.habilidades && c.habilidades.length > 0 && (
        <ul className="ataques">
          {c.habilidades.map((h, i) => (<li key={i}><b>{h.nome}</b> {h.texto}</li>))}
        </ul>
      )}
      {c.imunidades && <div className="ataques"><span className="def">Imunidades</span> {c.imunidades}</div>}

      <div className="cond-row">
        {c.condicoes.map((cond) => (
          <button key={cond.nome} className="cond on" onClick={() => onToggleCond(cond.nome)}>
            {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
          </button>
        ))}
        <div className="cond-add">
          <button type="button" aria-label="add condição" onClick={() => setCondOpen((v) => !v)}>+ condição</button>
          {condOpen && (
            <ul className="cond-options">
              {disponiveis.map((n) => (
                <li key={n}><button type="button" onClick={() => { onToggleCond(n); setCondOpen(false); }}>{n}</button></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Rodar — deve passar**

Run: `npx vitest run src/ui/Board.test.tsx`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add src/ui/Board.tsx src/ui/Board.test.tsx
git commit -m "feat: board do mestre (ficha ativa + lista de ameaças + PJs)"
```

---

### Task 13: Remover a UI antiga

**Files:**
- Delete: `src/ui/CombatantCard.tsx`, `src/ui/CombatantCard.test.tsx`, `src/ui/Tracker.tsx`, `src/ui/Tracker.test.tsx`, `src/ui/EncounterBuilder.tsx`, `src/ui/EncounterBuilder.test.tsx`, `src/ui/Bestiary.tsx`, `src/ui/Bestiary.test.tsx`

> Os componentes antigos foram substituídos pelas fases novas. `db/bestiary.ts`, `db/encounter.ts`, `store/combat.ts`, `domain/*` permanecem (reusados).

- [ ] **Step 1: Apagar os arquivos**

```bash
git rm src/ui/CombatantCard.tsx src/ui/CombatantCard.test.tsx \
       src/ui/Tracker.tsx src/ui/Tracker.test.tsx \
       src/ui/EncounterBuilder.tsx src/ui/EncounterBuilder.test.tsx \
       src/ui/Bestiary.tsx src/ui/Bestiary.test.tsx
```

- [ ] **Step 2: Confirmar que nada importa os removidos**

Run: `grep -rn "CombatantCard\|Tracker\|EncounterBuilder\|Bestiary" src --include=*.tsx --include=*.ts`
Expected: nenhuma referência (Board/Cadastros/etc. não importam os antigos).

- [ ] **Step 3: Commit**

```bash
git commit -m "chore: remover UI antiga (substituída pelas fases novas)"
```

---

### Task 14: Verificação final (typecheck + suíte + build)

**Files:** nenhum (verificação).

- [ ] **Step 1: Typecheck**

Run: `npx tsc --noEmit`
Expected: sem erros.

- [ ] **Step 2: Suíte completa**

Run: `npx vitest run`
Expected: tudo PASS — domain (combat, dados, ui), db (mappers), store (app, combat), ui (Modal, Cadastros, Montar, Iniciativa, Board). Os testes da UI antiga não existem mais.

- [ ] **Step 3: Build de produção**

Run: `npm run build`
Expected: `tsc -b && vite build` sem erros; bundle gerado.

- [ ] **Step 4: Commit (vazio, marco do skeleton)**

```bash
git commit --allow-empty -m "chore: walking skeleton Mestre de Batalha T20 (C1) completo"
```

---

## Self-review (preenchido pelo autor do plano)

- **Cobertura do spec (skeleton):**
  - Tipos ricos (ameaça completa, Player, marcador/init_bonus) → T1.
  - Rolagem de iniciativa no app (pura, RNG injetável) → T2; usada na fase → T11.
  - DB: ficha rica + players + mappers → T3; CRUD players + seed padrão → T4.
  - Máquina de fases + drafts + confirmar→board → T5.
  - Conversões ameaça/PJ → combatente (snapshot pro board) → T6.
  - Sistema de modal → T7; shell por fase + restaurar batalha no boot → T8.
  - Fase Cadastros (criar PJ/ameaça em modal) → T9.
  - Fase Montar (2 menus + marcador + quantidade) → T10.
  - Fase Iniciativa (rolar no app ou digitar + ordem ao vivo) → T11.
  - Board do mestre (ficha completa da ameaça do turno + lista de todas as ameaças com marcador + PJs menores + turno destacado + próximo) → T12.
  - IDV T20 + botões 44px → reusa tokens/classes já na main; modal segue o tema.
  - Reuso de `domain/combat` + `store/combat` → T6/T12.
  - Limpeza da UI antiga → T13; verificação final → T14.
- **Placeholders:** nenhum — todo código está completo e literal.
- **Consistência de tipos/assinaturas:** `Player`, `Monster`, `Combatant`, `Habilidade` (T1) usados igualmente em mappers (T3), conversões (T6) e UI. `spawn(m,count,genId)` e `pjParaCombatente(p,genId)` (T6) chamados em Montar (T10). `useApp` (T5): `irPara`, `adicionarSelecionado`, `removerSelecionado`, `setMarcador`, `setIniciativaDraft`, `confirmarIniciativa`, `novaBatalha`, `carregarCadastros` — todos consumidos pelas fases com a mesma assinatura. `useCombat` reusado sem alteração no Board. `pvPercent`/`isDown`/`CONDICOES_T20` já existentes.
- **Ordem de build:** o shell (T8) referencia componentes que só existem a partir da T12 — por isso o build de produção só é exigido na T14; até lá a verificação é `tsc`/`vitest` por arquivo (a suíte não importa `App.tsx`). Em execução subagent-driven, rodar `npm run build` só na T14.
- **Decisão registrada:** estende-se `spawn` (asserts por campo nos testes antigos toleram campos novos) em vez de criar função paralela. Campos ricos de ameaça vão para uma coluna `ficha` (JSON) — evita migração de múltiplas colunas.
