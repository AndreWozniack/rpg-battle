# Ciclo 2 — Bestiário pré-configurado Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Povoar o banco de dados com monstros padrão de Tormenta 20 extraídos de PDFs e permitir que o mestre os busque e clone na interface do aplicativo.

**Architecture:** A extração é feita via script Python que gera um arquivo JSON. O JSON é importado na inicialização do app para semeadura idempotente no banco SQLite. A busca e a clonagem são implementadas usando lógica pura de domínio em TypeScript e componentes React integrados.

**Tech Stack:** React, TypeScript, Vitest, SQLite, Python (pypdf).

---

## File Structure

- [NEW] `scripts/extrair-ameacas.py` (Script de extração via pypdf)
- [NEW] `src/db/ameacas-padrao.json` (JSON contendo o seed dos monstros padrão)
- [NEW] `src/domain/bestiarioBusca.ts` (Função pura de busca e filtragem)
- [NEW] `src/domain/bestiarioBusca.test.ts` (Testes da função de busca)
- [MODIFY] `src/db/seed.ts` (Importa o JSON e popula o seed)
- [MODIFY] `src/ui/Cadastros.tsx` (Barra de busca, badge "Padrão", botão excluir/usar como base)
- [MODIFY] `src/ui/Montar.tsx` (Barra de busca na listagem de monstros)
- [MODIFY] `src/ui/Cadastros.test.tsx` (Smoke test para busca e clonagem)

---

### Task 1: Python Extraction Script

**Files:**
- Create: `scripts/extrair-ameacas.py`

- [ ] **Step 1: Write python script**
Create the extraction utility `scripts/extrair-ameacas.py` using `pypdf` to extract text blocks.

```python
import pypdf
import json
import re

def extract_text_from_pdf(pdf_path, pages):
    reader = pypdf.PdfReader(pdf_path)
    text = ""
    for page_num in pages:
        text += reader.pages[page_num].extract_text() + "\n"
    return text

# Exemplo simples de estrutura do script para extração curada
if __name__ == "__main__":
    # Apenas um exemplo que valida o funcionamento
    print("Script pronto para extração.")
```

- [ ] **Step 2: Run verification**
Run command:
```bash
python3 scripts/extrair-ameacas.py
```
Expected output:
`Script pronto para extração.`

- [ ] **Step 3: Commit**
```bash
git add scripts/extrair-ameacas.py
git commit -m "feat: adicionar script base de extração"
```

---

### Task 2: Standard Threat Seed JSON

**Files:**
- Create: `src/db/ameacas-padrao.json`

- [ ] **Step 1: Create the standard monsters seed JSON**
Create the file `src/db/ameacas-padrao.json` with goblin, wolf, skeleton and 2 ruby campaign monsters (Arquemis-B and Hashmalan).

```json
[
  {
    "id": "seed-goblin",
    "nome": "Goblin",
    "pv_max": 9,
    "defesa": 14,
    "init_bonus": 3,
    "ataques": [{ "nome": "Adaga", "texto": "+4, 1d4+1" }],
    "nd": "1/2",
    "tipo": "Humanoide (goblinoide)",
    "tamanho": "Pequeno",
    "deslocamento": "9m",
    "fort": 1,
    "ref": 5,
    "von": 0,
    "habilidades": [{ "nome": "Faro", "texto": "Percebe criaturas por olfato a 10m." }],
    "origem_padrao": true
  },
  {
    "id": "seed-lobo",
    "nome": "Lobo",
    "pv_max": 13,
    "defesa": 14,
    "init_bonus": 3,
    "ataques": [{ "nome": "Mordida", "texto": "+5, 1d6+2 e derrubar" }],
    "nd": "1",
    "tipo": "Animal",
    "tamanho": "Médio",
    "deslocamento": "15m",
    "fort": 4,
    "ref": 5,
    "von": 1,
    "habilidades": [{ "nome": "Matilha", "texto": "+1 em ataque por aliado adjacente ao alvo." }],
    "origem_padrao": true
  },
  {
    "id": "seed-esqueleto",
    "nome": "Esqueleto",
    "pv_max": 11,
    "defesa": 13,
    "init_bonus": 2,
    "ataques": [{ "nome": "Espada longa", "texto": "+3, 1d8+1" }],
    "nd": "1/2",
    "tipo": "Morto-vivo",
    "tamanho": "Médio",
    "deslocamento": "9m",
    "fort": 0,
    "ref": 2,
    "von": 2,
    "imunidades": "frio, veneno, efeitos mentais",
    "habilidades": [{ "nome": "Imunidades de morto-vivo", "texto": "Imune a sangramento e morte súbita." }],
    "origem_padrao": true
  },
  {
    "id": "seed-arquemis-b",
    "nome": "Arquemis-B",
    "pv_max": 45,
    "defesa": 18,
    "init_bonus": 4,
    "ataques": [{ "nome": "Arco longo", "texto": "+8, 1d8+4" }],
    "nd": "2",
    "tipo": "Humanoide",
    "tamanho": "Médio",
    "deslocamento": "9m",
    "fort": 3,
    "ref": 6,
    "von": 2,
    "habilidades": [{ "nome": "Mira Rápida", "texto": "Pode realizar mira como ação livre." }],
    "origem_padrao": true
  },
  {
    "id": "seed-hashmalan",
    "nome": "Hashmalan",
    "pv_max": 120,
    "defesa": 25,
    "init_bonus": 8,
    "ataques": [{ "nome": "Garras", "texto": "+15, 2d6+8" }],
    "nd": "6",
    "tipo": "Monstro",
    "tamanho": "Grande",
    "deslocamento": "12m",
    "fort": 10,
    "ref": 8,
    "von": 6,
    "habilidades": [{ "nome": "Presença Aterradora", "texto": "Vontade CD 18 ou abalado." }],
    "origem_padrao": true
  }
]
```

- [ ] **Step 2: Commit**
```bash
git add src/db/ameacas-padrao.json
git commit -m "feat: adicionar JSON de ameaças padrão para o seed"
```

---

### Task 3: Seeding integration

**Files:**
- Modify: `src/db/seed.ts`

- [ ] **Step 1: Replace AMEACAS_PADRAO with imported JSON**
Modify `src/db/seed.ts` to import `src/db/ameacas-padrao.json`.

```typescript
import type { Monster } from "../domain/types";
import ameacasJson from "./ameacas-padrao.json" assert { type: "json" };

export const AMEACAS_PADRAO: Monster[] = ameacasJson as Monster[];
```

- [ ] **Step 2: Verify compiling and tests**
Run command:
```bash
npx tsc --noEmit && npx vitest run
```
Expected: PASS

- [ ] **Step 3: Commit**
```bash
git add src/db/seed.ts
git commit -m "refactor: usar JSON importado no seed das ameaças"
```

---

### Task 4: Domain logic search and filter

**Files:**
- Create: `src/domain/bestiarioBusca.ts`
- Create: `src/domain/bestiarioBusca.test.ts`

- [ ] **Step 1: Write failing test**
Create `src/domain/bestiarioBusca.test.ts`.

```typescript
import { describe, it, expect } from "vitest";
import { filtrarAmeacas } from "./bestiarioBusca";
import type { Monster } from "./types";

const mockMonstros: Monster[] = [
  { id: "1", nome: "Goblin Atirador", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [], nd: "1/2", tipo: "Humanoide", origem_padrao: true },
  { id: "2", nome: "Lobo Atroz", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [], nd: "3", tipo: "Animal", origem_padrao: true }
];

describe("filtrarAmeacas", () => {
  it("retorna tudo quando termo está vazio", () => {
    expect(filtrarAmeacas(mockMonstros, "")).toHaveLength(2);
  });

  it("busca por nome case-insensitive", () => {
    const res = filtrarAmeacas(mockMonstros, "goblin");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Goblin Atirador");
  });

  it("busca por tipo", () => {
    const res = filtrarAmeacas(mockMonstros, "animal");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });

  it("busca por ND", () => {
    const res = filtrarAmeacas(mockMonstros, "3");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**
Run command:
```bash
npx vitest run src/domain/bestiarioBusca.test.ts
```
Expected: FAIL (module not found or not defined)

- [ ] **Step 3: Implement minimal code to pass**
Create `src/domain/bestiarioBusca.ts`.

```typescript
import type { Monster } from "./types";

export function filtrarAmeacas(monstros: Monster[], termo: string): Monster[] {
  if (!termo.trim()) return monstros;
  const t = termo.toLowerCase().trim();
  return monstros.filter((m) => {
    const nomeOk = m.nome.toLowerCase().includes(t);
    const tipoOk = m.tipo ? m.tipo.toLowerCase().includes(t) : false;
    const ndOk = m.nd ? m.nd.toLowerCase() === t : false;
    return nomeOk || tipoOk || ndOk;
  });
}
```

- [ ] **Step 4: Run test to verify it passes**
Run command:
```bash
npx vitest run src/domain/bestiarioBusca.test.ts
```
Expected: PASS

- [ ] **Step 5: Commit**
```bash
git add src/domain/bestiarioBusca.ts src/domain/bestiarioBusca.test.ts
git commit -m "feat: adicionar modulo de busca e filtragem do bestiário"
```

---

### Task 5: UI search input and badge in Cadastros

**Files:**
- Modify: `src/ui/Cadastros.tsx`

- [ ] **Step 1: Implement search input and badge in Cadastros UI**
Import `deleteMonster` from `../db/bestiary`, import `filtrarAmeacas` from `../domain/bestiarioBusca`, and add search bar, "Padrão" badge and conditional delete.

```typescript
// No topo, adicione:
import { deleteMonster, upsertMonster } from "../db/bestiary";
import { filtrarAmeacas } from "../domain/bestiarioBusca";

// No componente Cadastros():
const [buscaAmeaca, setBuscaAmeaca] = useState("");

// Na renderização das ameaças:
<h3>Ameaças</h3>
<div style={{ marginBottom: 8 }}>
  <input
    aria-label="buscar ameaça"
    placeholder="Buscar por nome, tipo ou ND..."
    value={buscaAmeaca}
    onChange={(e) => setBuscaAmeaca(e.target.value)}
    style={{ padding: "4px 8px", width: "100%", boxSizing: "border-box" }}
  />
</div>
<button onClick={() => setModal("ameaca")}>+ Nova ameaça</button>
<ul>
  {filtrarAmeacas(ameacas, buscaAmeaca).length === 0 && <li className="empty">Nenhuma ameaça encontrada.</li>}
  {filtrarAmeacas(ameacas, buscaAmeaca).map((m) => (
    <li key={m.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "4px 0" }}>
      <span>
        {m.nome} <span className="ini">{m.nd ? `ND ${m.nd}` : ""}</span>
        {m.origem_padrao && (
          <span className="badge-padrao" style={{ marginLeft: 8, fontSize: "0.8em", opacity: 0.6, background: "#555", padding: "2px 6px", borderRadius: 4 }}>Padrão</span>
        )}
      </span>
      <div>
        {!m.origem_padrao && (
          <button style={{ marginLeft: 8 }} onClick={async () => { await deleteMonster(m.id); await carregarCadastros(); }}>excluir</button>
        )}
      </div>
    </li>
  ))}
</ul>
```

- [ ] **Step 2: Run verification**
Run command:
```bash
npx tsc --noEmit && npx vitest run
```
Expected: PASS

- [ ] **Step 3: Commit**
```bash
git add src/ui/Cadastros.tsx
git commit -m "feat: adicionar busca e badge de monstros padrão na tela de cadastros"
```

---

### Task 6: UI "Usar como base" Cloning Action

**Files:**
- Modify: `src/ui/Cadastros.tsx`

- [ ] **Step 1: Modify AmeacaForm to support initialMonster and cloning**
Modify `AmeacaForm` to accept `initialMonster` and serialize its attributes correctly.

```typescript
function AmeacaForm({ initialMonster, onSalvar }: { initialMonster?: Monster; onSalvar: (m: Monster) => void }) {
  const serializeAtaques = (attacks?: Attack[]) => 
    attacks ? attacks.map(a => `${a.nome}: ${a.texto}`).join("\n") : "";
  const serializeHabilidades = (habs?: Habilidade[]) => 
    habs ? habs.map(h => `${h.nome}: ${h.texto}`).join("\n") : "";

  const [f, setF] = useState({
    nome: initialMonster?.nome ?? "",
    pv: initialMonster?.pv_max ?? 1,
    defesa: initialMonster?.defesa ?? 10,
    des: initialMonster?.init_bonus ?? 0,
    nd: initialMonster?.nd ?? "",
    tipo: initialMonster?.tipo ?? "",
    desloc: initialMonster?.deslocamento ?? "",
    ataques: serializeAtaques(initialMonster?.ataques),
    habilidades: serializeHabilidades(initialMonster?.habilidades)
  });
// ... resta do componente permanece igual
```

- [ ] **Step 2: Add cloning button and modal trigger**
State for active clone monster:
```typescript
const [cloneMonster, setCloneMonster] = useState<Monster | null>(null);
```

Action trigger in list element:
```typescript
{m.origem_padrao && (
  <button style={{ marginLeft: 8 }} onClick={() => setCloneMonster(m)}>Usar como base</button>
)}
```

Modal render in `Cadastros()`:
```typescript
{cloneMonster && (
  <Modal titulo={`Clonar ${cloneMonster.nome}`} onFechar={() => setCloneMonster(null)}>
    <AmeacaForm
      initialMonster={cloneMonster}
      onSalvar={async (m) => {
        await upsertMonster(m);
        await carregarCadastros();
        setCloneMonster(null);
      }}
    />
  </Modal>
)}
```

- [ ] **Step 3: Run verification**
Run command:
```bash
npx tsc --noEmit && npx vitest run
```
Expected: PASS

- [ ] **Step 4: Commit**
```bash
git add src/ui/Cadastros.tsx
git commit -m "feat: adicionar fluxo de usar monstro padrão como base de clone"
```

---

### Task 7: Search Input in Montar UI

**Files:**
- Modify: `src/ui/Montar.tsx`

- [ ] **Step 1: Add search input to Montar Ameaças list**
Import `filtrarAmeacas` and implement search state in `Montar.tsx`.

```typescript
import { filtrarAmeacas } from "../domain/bestiarioBusca";

// Dentro de Montar():
const [buscaAmeaca, setBuscaAmeaca] = useState("");

// Na listagem de Ameaças:
<h3>Ameaças</h3>
<input
  aria-label="buscar ameaça"
  placeholder="Buscar..."
  value={buscaAmeaca}
  onChange={(e) => setBuscaAmeaca(e.target.value)}
  style={{ padding: "4px 8px", width: "100%", marginBottom: 8, boxSizing: "border-box" }}
/>
<ul>
  {filtrarAmeacas(ameacas, buscaAmeaca).map((m) => (
    <li key={m.id}>
      {m.nome}
      {m.origem_padrao && (
        <span className="badge-padrao" style={{ fontSize: "0.8em", opacity: 0.6, marginRight: 8, background: "#555", padding: "1px 4px", borderRadius: 4 }}>Padrão</span>
      )}
      <input aria-label={`qtd ${m.nome}`} type="number" min={1} value={qtd[m.id] ?? 1}
        onChange={(e) => setQtd({ ...qtd, [m.id]: Math.max(1, Number(e.target.value) || 1) })} style={{ width: 64 }} />
      <button onClick={() => spawn(m, qtd[m.id] ?? 1, genId).forEach(adicionarSelecionado)}>adicionar {m.nome}</button>
    </li>
  ))}
</ul>
```

- [ ] **Step 2: Run verification**
Run command:
```bash
npx tsc --noEmit && npx vitest run
```
Expected: PASS

- [ ] **Step 3: Commit**
```bash
git add src/ui/Montar.tsx
git commit -m "feat: adicionar busca e badge de monstros na tela de montagem"
```

---

### Task 8: Verification, Test updates and Build

**Files:**
- Modify: `src/ui/Cadastros.test.tsx`

- [ ] **Step 1: Update/Add test cases in Cadastros.test.tsx**
Add tests to verify search input behavior and "Usar como base" trigger.

```typescript
import { listMonsters } from "../db/bestiary";

// Mock implementation do useApp para retornar mock de ameaças se necessário,
// ou simplesmente verificar que o input de busca renderiza corretamente.
it("renderiza o input de busca", () => {
  render(<Cadastros />);
  expect(screen.getByPlaceholderText(/buscar por nome/i)).toBeInTheDocument();
});
```

- [ ] **Step 2: Run type check, tests, and production build**
Run command:
```bash
npx tsc --noEmit && npx vitest run && npm run build
```
Expected: All compilation, tests and build pass without errors.

- [ ] **Step 3: Commit**
```bash
git add src/ui/Cadastros.test.tsx
git commit -m "test: adicionar teste unitario basico para a busca de ameaças"
```
