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
