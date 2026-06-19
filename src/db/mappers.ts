import type { Monster, Encounter, Combatant } from "../domain/types";

export type MonsterRow = {
  id: string; nome: string; pv_max: number; defesa: number; init_bonus: number;
  pm_max: number | null; ataques: string; notas: string | null;
};

export function monsterToRow(m: Monster): MonsterRow {
  return {
    id: m.id, nome: m.nome, pv_max: m.pv_max, defesa: m.defesa,
    init_bonus: m.init_bonus, pm_max: m.pm_max ?? null,
    ataques: JSON.stringify(m.ataques), notas: m.notas ?? null,
  };
}

export function rowToMonster(r: MonsterRow): Monster {
  const m: Monster = {
    id: r.id, nome: r.nome, pv_max: r.pv_max, defesa: r.defesa,
    init_bonus: r.init_bonus, ataques: JSON.parse(r.ataques) as Monster["ataques"],
  };
  if (r.pm_max !== null) m.pm_max = r.pm_max;
  if (r.notas !== null) m.notas = r.notas;
  return m;
}

export type EncounterRow = {
  id: string; nome: string | null; rodada: number; turno_atual_idx: number;
  ativo: number; data: string;
};

export function encounterToRow(e: Encounter): EncounterRow {
  return {
    id: e.id, nome: e.nome ?? null, rodada: e.rodada,
    turno_atual_idx: e.turno_atual_idx, ativo: 1,
    data: JSON.stringify(e.combatants),
  };
}

export function rowToEncounter(r: EncounterRow): Encounter {
  const e: Encounter = {
    id: r.id, rodada: r.rodada, turno_atual_idx: r.turno_atual_idx,
    combatants: JSON.parse(r.data) as Combatant[],
  };
  if (r.nome !== null) e.nome = r.nome;
  return e;
}
