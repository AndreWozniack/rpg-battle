import { describe, it, expect } from "vitest";
import { sortByInitiative } from "./combat";
import type { Combatant } from "./types";

function c(id: string, iniciativa: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa, condicoes: [] };
}

describe("sortByInitiative", () => {
  it("ordena decrescente por iniciativa", () => {
    const out = sortByInitiative([c("a", 5), c("b", 18), c("c", 12)]);
    expect(out.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("empate mantém ordem de inserção (estável)", () => {
    const out = sortByInitiative([c("a", 10), c("b", 10), c("c", 10)]);
    expect(out.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("não muta o array de entrada", () => {
    const input = [c("a", 1), c("b", 2)];
    sortByInitiative(input);
    expect(input.map((x) => x.id)).toEqual(["a", "b"]);
  });
});
