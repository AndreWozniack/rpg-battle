# Design Spec: Sidebar Navigation Layout & Dropdown Bug Fix

Design specification for refactoring the main application navigation flow into a left sidebar layout and correcting the focus-loss bug when adding threats to the combat list.

## 1. Goal Description

Currently, the application uses a sequential navigation flow (header buttons/controls) to move between tabs/phases: `cadastros` (Registers), `montar` (Assemble/Prepare), `iniciativa` (Initiative), and `board` (Combat Board). We will refactor this to a persistent left sidebar layout using the Tormenta20 design tokens (gold accents, dark surfaces, serif fonts).

Additionally, there is a bug where clicking standard/custom threats to add them on the "Montar" page closes the dropdown search options instantly without actually adding them (due to a macOS Safari focus-shifting bug). We will implement a robust fix.

---

## 2. Proposed Changes

### 2.1 App Layout (`src/App.tsx` & `src/App.css`)

We will wrap the application root layout in a grid/flex layout:
- **Left Column**: Sidebar navigation. Width `220px`. Persistent.
  - Title/Logo at the top: `⚔️ T20 Iniciativa`
  - Navigation buttons: `Cadastros`, `Montar Batalha`, `Iniciativa`, `Combat Board`.
  - The "Combat Board" will be disabled or warning-styled if there is no active battle, or it can navigate normally showing the empty state.
  - Active button highlights with gold border, gold text, and gold icon accents.
- **Right Column**: Main view content, scrollable, with a standard padding of `24px`.

Let's define the CSS classes in `src/App.css`:
- `.app-container`: Grid layout `220px 1fr` with `height: 100vh` and `overflow: hidden`.
- `.sidebar-nav`: Dark `#1c1513` surface, bordered with `--cor-borda`. Contains logo and navigation links.
- `.sidebar-item`: Nav buttons with transition animations and Tormenta20 theme.
- `.view-container`: Scrollable area for active screen content.

### 2.2 Dropdown Closure Bug Fix (`src/ui/Montar.tsx`)

To prevent the dropdown from closing before the click action registers on macOS browsers (which do not focus buttons on click, resulting in a `null` or body `relatedTarget` during `onBlur`):
- We will add `onMouseDown={(e) => e.preventDefault()}` to the "adicionar" button and quantity controls inside the dropdown list.
- Because `onMouseDown` fires before `onBlur`, calling `preventDefault()` prevents the search input from losing focus. Focus remains on the input, the dropdown stays visible, and the click event fires correctly.

---

## 3. Verification Plan

### Automated Tests
- Run vitest tests:
  ```bash
  npx vitest run
  ```
- Ensure all existing tests in `src/ui/Cadastros.test.tsx`, `src/ui/Montar.test.tsx`, `src/ui/Iniciativa.test.tsx`, and `src/ui/Board.test.tsx` pass.
- We will update the tests to mock or check the presence of the sidebar navigation if they query the header buttons.

### Manual Verification
- Verify the sidebar is visually premium and matches the Tormenta20 color scheme.
- Verify clicking buttons inside the search dropdown in the `Montar` page successfully adds the selected threat to the combat list without closing the dropdown.
