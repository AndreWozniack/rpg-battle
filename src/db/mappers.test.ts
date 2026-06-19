import { describe, it, expect } from "vitest";
import { rowToMonster, monsterToRow, rowToEncounter, encounterToRow } from "./mappers";
import type { Monster, Encounter } from "../domain/types";

const monster: Monster = {
  id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  pm_max: undefined, ataques: [{ nome: "Adaga", texto: "+4" }], notas: "covarde",
};

describe("monster mappers", () => {
  it("round-trip monster -> row -> monster", () => {
    expect(rowToMonster(monsterToRow(monster))).toEqual(monster);
  });
  it("serializa ataques como JSON na row", () => {
    expect(monsterToRow(monster).ataques).toBe('[{"nome":"Adaga","texto":"+4"}]');
  });
});

const encounter: Encounter = {
  id: "e1", nome: "Emboscada", rodada: 2, turno_atual_idx: 1,
  combatants: [
    { id: "c1", nome_display: "Goblin 1", origem: { tipo: "bestiary", monster_id: "m1" },
      iniciativa: 12, pv_atual: 5, pv_max: 9, defesa: 14, ataques: [], condicoes: [{ nome: "Caído" }] },
  ],
};

describe("encounter mappers", () => {
  it("round-trip encounter -> row -> encounter", () => {
    expect(rowToEncounter(encounterToRow(encounter))).toEqual(encounter);
  });
});
