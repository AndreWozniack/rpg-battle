import type { ReactNode } from "react";

type Props = { label: ReactNode; children: ReactNode; className?: string };

export function Field({ label, children, className = "" }: Props) {
  return (
    <label className={`flex flex-col gap-1 ${className}`}>
      <span className="text-xs uppercase tracking-wide text-texto-suave">{label}</span>
      {children}
    </label>
  );
}
