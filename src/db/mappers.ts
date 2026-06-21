import type { Monster, Encounter, Combatant, Player, Attack, Habilidade, Sessao } from "../domain/types";

type FichaMonstro = {
  nd?: string; tipo?: string; tamanho?: string; deslocamento?: string;
  fort?: number; ref?: number; von?: number;
  imunidades?: string; resistencias?: string; pericias?: string;
  habilidades?: Habilidade[]; origem_padrao?: boolean;
};

export type MonsterRow = {
  id: string; nome: string; pv_max: number; defesa: number; init_bonus: number;
  pm_max: number | null; ataques: string; notas: string | null; ficha: string;
};

const FICHA_KEYS: (keyof FichaMonstro)[] = [
  "nd", "tipo", "tamanho", "deslocamento", "fort", "ref", "von",
  "imunidades", "resistencias", "pericias", "habilidades", "origem_padrao",
];

export function monsterToRow(m: Monster): MonsterRow {
  const ficha: FichaMonstro = {};
  for (const k of FICHA_KEYS) {
    const v = (m as Record<string, unknown>)[k];
    if (v !== undefined) (ficha as Record<string, unknown>)[k] = v;
  }
  return {
    id: m.id, nome: m.nome, pv_max: m.pv_max, defesa: m.defesa,
    init_bonus: m.init_bonus, pm_max: m.pm_max ?? null,
    ataques: JSON.stringify(m.ataques), notas: m.notas ?? null,
    ficha: JSON.stringify(ficha),
  };
}

export function rowToMonster(r: MonsterRow): Monster {
  const m: Monster = {
    id: r.id, nome: r.nome, pv_max: r.pv_max, defesa: r.defesa,
    init_bonus: r.init_bonus, ataques: JSON.parse(r.ataques) as Attack[],
  };
  if (r.pm_max !== null) m.pm_max = r.pm_max;
  if (r.notas !== null) m.notas = r.notas;
  const ficha = JSON.parse(r.ficha || "{}") as FichaMonstro;
  for (const k of FICHA_KEYS) {
    if (ficha[k] !== undefined) (m as Record<string, unknown>)[k] = ficha[k];
  }
  return m;
}

type FichaPlayer = {
  nivel?: number; pv_max?: number; pm_max?: number; defesa?: number;
  fort?: number; ref?: number; von?: number;
  imunidades?: string; resistencias?: string; pericias?: string;
  ataques?: Attack[]; habilidades?: Habilidade[]; notas?: string;
};

export type PlayerRow = {
  id: string; nome: string; init_bonus: number; ficha: string;
};

const PLAYER_KEYS: (keyof FichaPlayer)[] = [
  "nivel", "pv_max", "pm_max", "defesa", "fort", "ref", "von",
  "imunidades", "resistencias", "pericias", "ataques", "habilidades", "notas",
];

export function playerToRow(p: Player): PlayerRow {
  const ficha: FichaPlayer = {};
  for (const k of PLAYER_KEYS) {
    const v = (p as Record<string, unknown>)[k];
    if (v !== undefined) (ficha as Record<string, unknown>)[k] = v;
  }
  return { id: p.id, nome: p.nome, init_bonus: p.init_bonus, ficha: JSON.stringify(ficha) };
}

export function rowToPlayer(r: PlayerRow): Player {
  const p: Player = { id: r.id, nome: r.nome, init_bonus: r.init_bonus };
  const ficha = JSON.parse(r.ficha || "{}") as FichaPlayer;
  for (const k of PLAYER_KEYS) {
    if (ficha[k] !== undefined) (p as Record<string, unknown>)[k] = ficha[k];
  }
  return p;
}

export type EncounterRow = {
  id: string; sessao_id: string; nome: string | null; status: string;
  rodada: number; turno_atual_idx: number; data: string;
};

export function encounterToRow(e: Encounter): EncounterRow {
  return {
    id: e.id, sessao_id: e.sessao_id, nome: e.nome ?? null, status: e.status,
    rodada: e.rodada, turno_atual_idx: e.turno_atual_idx,
    data: JSON.stringify(e.combatants),
  };
}

export function rowToEncounter(r: EncounterRow): Encounter {
  const e: Encounter = {
    id: r.id, sessao_id: r.sessao_id, status: r.status as Encounter["status"],
    rodada: r.rodada, turno_atual_idx: r.turno_atual_idx,
    combatants: JSON.parse(r.data) as Combatant[],
  };
  if (r.nome !== null) e.nome = r.nome;
  return e;
}

export type SessaoRow = { id: string; nome: string; data: string };

export function sessaoToRow(s: Sessao): SessaoRow {
  return { id: s.id, nome: s.nome, data: s.data };
}

export function rowToSessao(r: SessaoRow): Sessao {
  return { id: r.id, nome: r.nome, data: r.data };
}
