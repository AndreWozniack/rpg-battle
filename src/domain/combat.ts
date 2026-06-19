import type { Combatant } from "./types";

export function sortByInitiative(combatants: Combatant[]): Combatant[] {
  return combatants
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.iniciativa - a.c.iniciativa || a.i - b.i)
    .map((x) => x.c);
}
