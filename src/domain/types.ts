export type Attack = { nome: string; texto: string };
export type Habilidade = { nome: string; texto: string };

export type Monster = {
  id: string;
  nome: string;
  pv_max: number;
  defesa: number;
  init_bonus: number;
  pm_max?: number;
  ataques: Attack[];
  notas?: string;
  nd?: string;
  tipo?: string;
  tamanho?: string;
  deslocamento?: string;
  fort?: number;
  ref?: number;
  von?: number;
  imunidades?: string;
  resistencias?: string;
  pericias?: string;
  habilidades?: Habilidade[];
  origem_padrao?: boolean;
};

export type Player = {
  id: string;
  nome: string;
  nivel?: number;
  init_bonus: number;
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  notas?: string;
};

export type ConditionTag = { nome: string; rodadas?: number };

export type CombatantOrigin =
  | { tipo: "bestiary"; monster_id: string }
  | { tipo: "avulso" }
  | { tipo: "pj"; player_id?: string };

export type Combatant = {
  id: string;
  nome_display: string;
  origem: CombatantOrigin;
  iniciativa: number;
  init_bonus?: number;
  marcador?: string;
  pv_atual?: number;
  pv_max?: number;
  defesa?: number;
  ataques?: Attack[];
  habilidades?: Habilidade[];
  deslocamento?: string;
  fort?: number;
  ref?: number;
  von?: number;
  imunidades?: string;
  resistencias?: string;
  pericias?: string;
  tipo?: string;
  tamanho?: string;
  nd?: string;
  condicoes: ConditionTag[];
};

export type Encounter = {
  id: string;
  nome?: string;
  rodada: number;
  turno_atual_idx: number;
  combatants: Combatant[];
};
