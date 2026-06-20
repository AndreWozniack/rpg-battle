import { describe, it, expect } from "vitest";
import { filtrarAmeacas } from "./bestiarioBusca";
import type { Monster } from "./types";

const mockMonstros: Monster[] = [
  { id: "1", nome: "Goblin Atirador", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [], nd: "1/2", tipo: "Humanoide", origem_padrao: true },
  { id: "2", nome: "Lobo Atroz", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [], nd: "3", tipo: "Animal", origem_padrao: true }
];

describe("filtrarAmeacas", () => {
  it("retorna tudo quando termo está vazio", () => {
    expect(filtrarAmeacas(mockMonstros, "")).toHaveLength(2);
  });

  it("busca por nome case-insensitive", () => {
    const res = filtrarAmeacas(mockMonstros, "goblin");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Goblin Atirador");
  });

  it("busca por tipo", () => {
    const res = filtrarAmeacas(mockMonstros, "animal");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });

  it("busca por ND", () => {
    const res = filtrarAmeacas(mockMonstros, "3");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });
});
