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
