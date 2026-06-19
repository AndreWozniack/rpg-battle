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
