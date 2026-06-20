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

  it("ignora acentuação e diacríticos", () => {
    const res = filtrarAmeacas(mockMonstros, "lobo atröz");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });

  it("permite prefixo 'nd' na busca", () => {
    const res = filtrarAmeacas(mockMonstros, "nd 3");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });

  it("lida corretamente com campos opcionais ausentes", () => {
    const monstrosSemCampos: Monster[] = [
      { id: "3", nome: "Construto Sem Tipo", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [] }
    ];
    const res = filtrarAmeacas(monstrosSemCampos, "construto");
    expect(res).toHaveLength(1);
  });

  it("trata espaços extras e leading/trailing whitespace no termo de busca", () => {
    const res = filtrarAmeacas(mockMonstros, " lobo ");
    expect(res).toHaveLength(1);
    expect(res[0].nome).toBe("Lobo Atroz");
  });

  it("normaliza hífens para espaços no nome e na busca", () => {
    const monstrosComHifen: Monster[] = [
      { id: "4", nome: "Lobo-Atroz", pv_max: 10, defesa: 10, init_bonus: 0, ataques: [] }
    ];
    expect(filtrarAmeacas(monstrosComHifen, "lobo atroz")).toHaveLength(1);
    expect(filtrarAmeacas(monstrosComHifen, "lobo-atroz")).toHaveLength(1);
  });

  it("permite prefixo 'nd' em formatos variados", () => {
    expect(filtrarAmeacas(mockMonstros, "nd  3")).toHaveLength(1);
    expect(filtrarAmeacas(mockMonstros, "nd3")).toHaveLength(1);
    expect(filtrarAmeacas(mockMonstros, "nd-3")).toHaveLength(1);
  });
});
