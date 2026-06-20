import type { Combatant, Encounter, ConditionTag, Monster, Player } from "./types";

export function sortByInitiative(combatants: Combatant[]): Combatant[] {
  return combatants
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.iniciativa - a.c.iniciativa || a.i - b.i)
    .map((x) => x.c);
}

export function nextTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atEnd = e.turno_atual_idx >= n - 1;
  return {
    ...e,
    turno_atual_idx: atEnd ? 0 : e.turno_atual_idx + 1,
    rodada: atEnd ? e.rodada + 1 : e.rodada,
  };
}

export function prevTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atStart = e.turno_atual_idx <= 0;
  if (atStart && e.rodada <= 1) return { ...e, turno_atual_idx: 0, rodada: 1 };
  return {
    ...e,
    turno_atual_idx: atStart ? n - 1 : e.turno_atual_idx - 1,
    rodada: atStart ? e.rodada - 1 : e.rodada,
  };
}

export function applyDamage(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  return { ...c, pv_atual: Math.max(0, c.pv_atual - amount) };
}

export function applyHeal(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  const teto = c.pv_max ?? c.pv_atual + amount;
  return { ...c, pv_atual: Math.min(teto, c.pv_atual + amount) };
}

export function isDown(c: Combatant): boolean {
  return c.pv_atual === 0;
}

export function toggleCondition(c: Combatant, cond: ConditionTag): Combatant {
  const existe = c.condicoes.some((x) => x.nome === cond.nome);
  const condicoes = existe
    ? c.condicoes.filter((x) => x.nome !== cond.nome)
    : [...c.condicoes, cond];
  return { ...c, condicoes };
}

export function spawn(m: Monster, count: number, genId: () => string): Combatant[] {
  return Array.from({ length: count }, (_, i) => ({
    id: genId(),
    nome_display: count === 1 ? m.nome : `${m.nome} ${i + 1}`,
    origem: { tipo: "bestiary", monster_id: m.id },
    iniciativa: 0,
    init_bonus: m.init_bonus,
    pv_atual: m.pv_max,
    pv_max: m.pv_max,
    defesa: m.defesa,
    ataques: m.ataques,
    habilidades: m.habilidades,
    deslocamento: m.deslocamento,
    fort: m.fort,
    ref: m.ref,
    von: m.von,
    imunidades: m.imunidades,
    resistencias: m.resistencias,
    pericias: m.pericias,
    tipo: m.tipo,
    tamanho: m.tamanho,
    nd: m.nd,
    condicoes: [],
  }));
}

export function pjParaCombatente(p: Player, genId: () => string): Combatant {
  return {
    id: genId(),
    nome_display: p.nome,
    origem: { tipo: "pj", player_id: p.id },
    iniciativa: 0,
    init_bonus: p.init_bonus,
    pv_atual: p.pv_max,
    pv_max: p.pv_max,
    defesa: p.defesa,
    ataques: p.ataques,
    condicoes: [],
  };
}
