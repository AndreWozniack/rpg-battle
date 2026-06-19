import { describe, it, expect } from "vitest";
import { sortByInitiative, nextTurn, prevTurn } from "./combat";
import type { Combatant, Encounter } from "./types";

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

function enc(idx: number, rodada: number): Encounter {
  return {
    id: "e1",
    rodada,
    turno_atual_idx: idx,
    combatants: [c("a", 3), c("b", 2), c("c", 1)],
  };
}

describe("nextTurn", () => {
  it("avança o índice", () => {
    expect(nextTurn(enc(0, 1)).turno_atual_idx).toBe(1);
  });
  it("no fim da lista volta ao topo e incrementa rodada", () => {
    const out = nextTurn(enc(2, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(2);
  });
});

describe("prevTurn", () => {
  it("volta o índice", () => {
    expect(prevTurn(enc(1, 2)).turno_atual_idx).toBe(0);
  });
  it("no topo volta pro fim e decrementa rodada", () => {
    const out = prevTurn(enc(0, 2));
    expect(out.turno_atual_idx).toBe(2);
    expect(out.rodada).toBe(1);
  });
  it("não decrementa rodada abaixo de 1", () => {
    const out = prevTurn(enc(0, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(1);
  });
});
