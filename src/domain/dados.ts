export function rolarD20(rng: () => number = Math.random): number {
  return Math.floor(rng() * 20) + 1;
}

export function rolarIniciativa(
  initBonus: number,
  rng: () => number = Math.random,
): { d20: number; total: number } {
  const d20 = rolarD20(rng);
  return { d20, total: d20 + initBonus };
}
