import type { Combatant, Encounter } from "./types";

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
