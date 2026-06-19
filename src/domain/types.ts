export type Attack = { nome: string; texto: string };

export type Monster = {
  id: string;
  nome: string;
  pv_max: number;
  defesa: number;
  init_bonus: number;
  pm_max?: number;
  ataques: Attack[];
  notas?: string;
};

export type ConditionTag = { nome: string; rodadas?: number };

export type CombatantOrigin =
  | { tipo: "bestiary"; monster_id: string }
  | { tipo: "avulso" }
  | { tipo: "pj" };

export type Combatant = {
  id: string;
  nome_display: string;
  origem: CombatantOrigin;
  iniciativa: number;
  pv_atual?: number; // pj: opcional
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  condicoes: ConditionTag[];
};

export type Encounter = {
  id: string;
  nome?: string;
  rodada: number;
  turno_atual_idx: number;
  combatants: Combatant[];
};
