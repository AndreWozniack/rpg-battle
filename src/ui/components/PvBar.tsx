function corPv(percent: number): string {
  if (percent > 50) return "bg-verde";
  if (percent > 25) return "bg-ouro";
  return "bg-perigo";
}

export function PvBar({ percent }: { percent: number }) {
  return (
    <div className="flex-1 min-w-[120px] h-3 bg-superficie-2 border border-borda rounded-full overflow-hidden">
      <div className={`h-full ${corPv(percent)}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

export function PmBar({ percent }: { percent: number }) {
  return (
    <div className="flex-1 min-w-[120px] h-3 bg-superficie-2 border border-borda rounded-full overflow-hidden">
      <div className="h-full bg-azul" style={{ width: `${percent}%` }} />
    </div>
  );
}
