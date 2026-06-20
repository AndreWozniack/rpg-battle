export function PvBar({ percent }: { percent: number }) {
  return (
    <div className="flex-1 min-w-[120px] h-3 bg-rubi-escuro rounded-full overflow-hidden">
      <div className="h-full bg-rubi" style={{ width: `${percent}%` }} />
    </div>
  );
}
