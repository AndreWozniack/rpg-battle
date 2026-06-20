import type { ReactNode } from "react";

type Props = { children: ReactNode; className?: string; muted?: boolean };

export function StatLabel({ children, className = "", muted = false }: Props) {
  return (
    <span className={`text-[13px] uppercase tracking-wide ${muted ? "text-texto-suave" : "text-ouro"} ${className}`}>
      {children}
    </span>
  );
}
