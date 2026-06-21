import { describe, it, expect } from "vitest";
import { rowToMonster, monsterToRow, rowToEncounter, encounterToRow, rowToPlayer, playerToRow, rowToSessao, sessaoToRow } from "./mappers";
import type { Monster, Encounter, Player, Sessao } from "../domain/types";

const monster: Monster = {
  id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  pm_max: undefined, ataques: [{ nome: "Adaga", texto: "+4" }], notas: "covarde",
  nd: "1", tipo: "Humanoide", tamanho: "Pequeno", deslocamento: "9m",
  fort: 2, ref: 5, von: 0, imunidades: "veneno", resistencias: "",
  pericias: "Furtividade +8", habilidades: [{ nome: "Faro", texto: "fareja" }],
  origem_padrao: true,
};

describe("monster mappers", () => {
  it("round-trip monster -> row -> monster", () => {
    expect(rowToMonster(monsterToRow(monster))).toEqual(monster);
  });
  it("serializa ataques como JSON na row", () => {
    expect(monsterToRow(monster).ataques).toBe('[{"nome":"Adaga","texto":"+4"}]');
  });
  it("campos ricos vão para a coluna ficha (JSON)", () => {
    const ficha = JSON.parse(monsterToRow(monster).ficha);
    expect(ficha.nd).toBe("1");
    expect(ficha.habilidades).toEqual([{ nome: "Faro", texto: "fareja" }]);
  });
});

const player: Player = {
  id: "p1", nome: "Arsenal", nivel: 3, init_bonus: 5,
  pv_max: 45, pm_max: 12, defesa: 19, fort: 4, ref: 6, von: 2,
  imunidades: "", resistencias: "frio 5", pericias: "Luta +9",
  ataques: [{ nome: "Espada", texto: "+8" }],
  habilidades: [{ nome: "Ataque Especial", texto: "1x/cena" }],
  notas: "",
};

describe("player mappers", () => {
  it("round-trip player -> row -> player (ficha rica)", () => {
    expect(rowToPlayer(playerToRow(player))).toEqual(player);
  });
});

const encounter: Encounter = {
  id: "e1", sessao_id: "s1", nome: "Emboscada", status: "ativo", rodada: 2, turno_atual_idx: 1,
  combatants: [
    { id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" },
      iniciativa: 12, init_bonus: 3, marcador: "vermelho 1", pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [{ nome: "Caído" }] },
  ],
};

describe("encounter mappers", () => {
  it("round-trip encounter -> row -> encounter", () => {
    expect(rowToEncounter(encounterToRow(encounter))).toEqual(encounter);
  });
});

const sessao: Sessao = { id: "s1", nome: "Sessão 12", data: "2026-06-20" };

describe("sessao mappers", () => {
  it("round-trip sessao -> row -> sessao", () => {
    expect(rowToSessao(sessaoToRow(sessao))).toEqual(sessao);
  });
});
