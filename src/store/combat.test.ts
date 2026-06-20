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

  it("setIniciativa mantém o turno no combatente certo após reordenar", () => {
    useCombat.getState().startEncounter([c("a", 20), c("b", 15), c("c", 10)]);
    useCombat.getState().next();
    expect(useCombat.getState().encounter!.combatants[useCombat.getState().encounter!.turno_atual_idx].id).toBe("b");
    useCombat.getState().setIniciativa("c", 25);
    const e = useCombat.getState().encounter!;
    expect(e.combatants.map((x) => x.id)).toEqual(["c", "a", "b"]);
    expect(e.combatants[e.turno_atual_idx].id).toBe("b");
  });

  it("removeCombatant não pula o turno do combatente atual ao remover alguém anterior na lista", () => {
    useCombat.getState().startEncounter([c("a", 20), c("b", 15), c("c", 10), c("d", 5)]);
    useCombat.getState().next();
    expect(useCombat.getState().encounter!.combatants[useCombat.getState().encounter!.turno_atual_idx].id).toBe("b");
    useCombat.getState().removeCombatant("a");
    const e = useCombat.getState().encounter!;
    expect(e.combatants.map((x) => x.id)).toEqual(["b", "c", "d"]);
    expect(e.combatants[e.turno_atual_idx].id).toBe("b");
  });

  it("removeCombatant do combatente atual avança o ponteiro mantendo-o em faixa", () => {
    useCombat.getState().startEncounter([c("a", 20), c("b", 15), c("c", 10)]);
    useCombat.getState().next();
    useCombat.getState().removeCombatant("b");
    const e = useCombat.getState().encounter!;
    expect(e.combatants.map((x) => x.id)).toEqual(["a", "c"]);
    expect(e.turno_atual_idx).toBe(1);
  });
});
