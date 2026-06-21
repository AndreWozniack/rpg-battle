import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";

vi.mock("../db/encounter", () => ({
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadEncontroAtivo: vi.fn().mockResolvedValue(null),
}));

import { Encontro } from "./Encontro";
import { useCombat } from "../store/combat";

beforeEach(() => {
  useCombat.setState({ encounter: null });
  useCombat.getState().iniciar({
    id: "e1",
    sessao_id: "s1",
    combatants: [
      {
        id: "a",
        nome_display: "Goblin 1",
        origem: { tipo: "bestiary", monster_id: "m1" },
        iniciativa: 18,
        init_bonus: 3,
        pv_atual: 9,
        pv_max: 9,
        defesa: 14,
        condicoes: [],
      },
      {
        id: "b",
        nome_display: "Davi",
        origem: { tipo: "pj" },
        iniciativa: 9,
        init_bonus: 5,
        pv_atual: 40,
        pv_max: 40,
        defesa: 22,
        condicoes: [],
      },
    ],
  });
});

describe("Encontro", () => {
  it("mostra a rodada e avança o turno", () => {
    render(<Encontro />);
    expect(screen.getByText(/Rodada 1/i)).toBeInTheDocument();
    fireEvent.click(screen.getByText(/Próximo/i));
    expect(useCombat.getState().encounter!.turno_atual_idx).toBe(1);
  });
});
