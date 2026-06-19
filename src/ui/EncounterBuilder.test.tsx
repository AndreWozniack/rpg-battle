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
