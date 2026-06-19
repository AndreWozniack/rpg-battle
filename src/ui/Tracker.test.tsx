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
