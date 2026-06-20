export function pvPercent(atual: number, max: number): number {
  if (max <= 0) return 0;
  const pct = (atual / max) * 100;
  return Math.max(0, Math.min(100, pct));
}
