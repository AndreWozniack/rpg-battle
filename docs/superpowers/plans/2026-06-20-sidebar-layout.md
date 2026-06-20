# Sidebar Navigation Layout & Dropdown Fix Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Refactor the main application layout to feature a persistent Tormenta20-themed sidebar navigation and fix the focus-loss bug when selecting threats to add on the "Montar" screen.

**Architecture:** Update the root `App.tsx` component layout to render a persistent navigation sidebar on the left and a scrollable viewport on the right. Fix macOS focus-loss by applying `onMouseDown` prevent-default overrides on dropdown interactivity elements.

**Tech Stack:** React, TypeScript, Zustand, CSS, Vitest.

---

### Task 1: Fix Focus Loss Bug in `Montar` Dropdown

**Files:**
- Modify: `src/ui/Montar.tsx`
- Test: `src/ui/Montar.test.tsx`

- [ ] **Step 1: Apply `onMouseDown` prevent-default on Montar inputs and buttons**
  Modify `src/ui/Montar.tsx` inside the dropdown list items to prevent input focus-loss when interacting with quantity inputs or add buttons.
  Add `onMouseDown={(e) => e.preventDefault()}` to:
  1. The quantity input: `<input aria-label={...} type="number" ... onMouseDown={(e) => e.stopPropagation()} />` (or preventDefault to preserve focus on the main search input).
  2. The button: `<button onClick={...} onMouseDown={(e) => e.preventDefault()}>adicionar {m.nome}</button>`
  Also ensure that when "adicionar" is clicked, we also focus back the search input just in case, or keep it open.
  
- [ ] **Step 2: Run Vitest to check existing tests**
  Run: `npx vitest run src/ui/Montar.test.tsx`
  Expected: PASS

- [ ] **Step 3: Commit Task 1**
  ```bash
  git add src/ui/Montar.tsx
  git commit -m "fix: impedir fechamento precoce do dropdown ao adicionar ameaca na montagem"
  ```

---

### Task 2: Implement Sidebar Navigation in App Layout and Styles

**Files:**
- Modify: `src/App.tsx`
- Modify: `src/App.css`

- [ ] **Step 1: Define CSS styles for sidebar layout**
  Add the following classes to `src/App.css`:
  ```css
  .app-container {
    display: grid;
    grid-template-columns: 220px 1fr;
    height: 100vh;
    background: var(--cor-fundo);
    overflow: hidden;
  }
  
  .sidebar-nav {
    background: var(--cor-superficie);
    border-right: 2px solid var(--rubi-escuro);
    display: flex;
    flex-direction: column;
    padding: 16px 8px;
    gap: 8px;
    box-sizing: border-box;
  }
  
  .sidebar-logo {
    font-family: var(--fonte-display);
    font-size: 18px;
    color: var(--ouro);
    font-weight: bold;
    text-align: center;
    padding: 8px 4px 16px 4px;
    border-bottom: 1px solid var(--rubi-escuro);
    margin-bottom: 12px;
  }
  
  .sidebar-item {
    font-family: var(--fonte-display);
    font-size: 14px;
    color: var(--cor-texto-suave);
    background: transparent;
    border: 1px solid transparent;
    border-radius: var(--raio);
    padding: 10px 12px;
    text-align: left;
    cursor: pointer;
    transition: all 0.2s ease;
    display: flex;
    align-items: center;
    gap: 8px;
  }
  
  .sidebar-item:hover {
    background: var(--cor-superficie-2);
    color: var(--cor-texto);
  }
  
  .sidebar-item.active {
    color: var(--ouro);
    background: var(--cor-superficie-2);
    border-color: var(--ouro);
    font-weight: bold;
  }
  
  .sidebar-item:disabled {
    opacity: 0.4;
    cursor: not-allowed;
    background: transparent;
    border-color: transparent;
  }
  
  .view-viewport {
    height: 100vh;
    overflow-y: auto;
    padding: 24px;
    box-sizing: border-box;
  }
  ```

- [ ] **Step 2: Restructure `src/App.tsx` layout**
  Modify `src/App.tsx` to include the persistent sidebar and wrap the views in the new layout structure:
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
    const encounter = useCombat((s) => s.encounter);

    useEffect(() => {
      carregarCadastros().catch(() => {});
      loadActive()
        .then(() => {
          if (useCombat.getState().encounter) irPara("board");
        })
        .catch(() => {});
    }, [carregarCadastros, loadActive, irPara]);

    return (
      <div className="app-container">
        <aside className="sidebar-nav">
          <div className="sidebar-logo">⚔️ T20 Batalhas</div>
          
          <button
            className={`sidebar-item ${fase === "cadastros" ? "active" : ""}`}
            onClick={() => irPara("cadastros")}
          >
            📁 Cadastros
          </button>
          
          <button
            className={`sidebar-item ${fase === "montar" ? "active" : ""}`}
            onClick={() => irPara("montar")}
          >
            🛠️ Montar Batalha
          </button>
          
          <button
            className={`sidebar-item ${fase === "iniciativa" ? "active" : ""}`}
            onClick={() => irPara("iniciativa")}
          >
            🎲 Iniciativa
          </button>
          
          <button
            className={`sidebar-item ${fase === "board" ? "active" : ""}`}
            disabled={!encounter}
            onClick={() => irPara("board")}
            title={!encounter ? "Inicie uma batalha primeiro" : ""}
          >
            🏟️ Combat Board
          </button>
        </aside>
        
        <main className="view-viewport">
          {fase === "cadastros" && <Cadastros />}
          {fase === "montar" && <Montar />}
          {fase === "iniciativa" && <Iniciativa />}
          {fase === "board" && <Board />}
        </main>
      </div>
    );
  }
  ```

- [ ] **Step 3: Commit Task 2**
  ```bash
  git add src/App.tsx src/App.css
  git commit -m "feat: implementar layout de barra lateral persistente"
  ```

---

### Task 3: Adjust Individual UI View Triggers and Tests

**Files:**
- Modify: `src/ui/Cadastros.tsx`
- Modify: `src/ui/Montar.tsx`
- Modify: `src/ui/Iniciativa.tsx`
- Modify: `src/ui/Board.tsx`
- Modify: `src/ui/Cadastros.test.tsx`
- Modify: `src/ui/Montar.test.tsx`
- Modify: `src/ui/Iniciativa.test.tsx`
- Modify: `src/ui/Board.test.tsx`

- [ ] **Step 1: Clean up sequential navigation headers in screen components**
  Remove headers / next-prev navigation buttons that are now handled by the sidebar:
  1. In `src/ui/Cadastros.tsx`:
     Remove lines 28-30: `<button onClick={() => irPara("montar")}>Montar batalha ▶</button>` and the `.tracker-head` `.turn-ctl` wrapper if it's empty, keeping just the title `<h2>Cadastros</h2>`.
  2. In `src/ui/Montar.tsx`:
     Remove lines 20-23:
     ```tsx
     <div className="turn-ctl">
       <button className="end" onClick={() => irPara("cadastros")}>◀ Cadastros</button>
       <button disabled={selecionados.length === 0} onClick={() => irPara("iniciativa")}>Iniciativa ▶</button>
     </div>
     ```
     Keep `<h2>Montar batalha</h2>`.
  3. In `src/ui/Iniciativa.tsx`:
     Remove from `.turn-ctl`: `<button className="end" onClick={() => irPara("montar")}>◀ Montar</button>` and the bottom button `<button disabled={selecionados.length === 0} onClick={confirmarIniciativa}>Confirmar e ir pro board ▶</button>`. But wait! How does a user confirm initiative and go to the board? We should keep the bottom button `Confirmar e ir pro board ▶` as it transitions the state of the app (confirming initiative loads combatants to the active encounter and switches page to `board`). So keep `Confirmar e ir pro board ▶`.
  4. In `src/ui/Board.tsx`:
     Keep combat controls (`◀ Anterior`, `Próximo ▶`, `Nova batalha`).

- [ ] **Step 2: Update UI component test cases**
  Since some tests might expect specific header buttons (like `Montar batalha ▶`), update the tests to look for sidebar elements or check navigation flows accordingly.
  Let's check `src/ui/Cadastros.test.tsx` and see what it expects.
  Wait, let's run the tests to find failures.
  Run: `npx vitest run`
  
- [ ] **Step 3: Fix type errors & run full verification**
  Run: `npx tsc --noEmit && npx vitest run && npm run build`
  Expected: All tests pass, compilation successful.

- [ ] **Step 4: Commit Task 3**
  ```bash
  git add src/ui/
  git commit -m "refactor: remover botoes de navegacao redundantes e atualizar testes"
  ```
