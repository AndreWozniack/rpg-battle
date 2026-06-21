import type { HTMLAttributes } from "react";

type Props = HTMLAttributes<HTMLDivElement> & { ativo?: boolean };

export function Card({ ativo = false, className = "", ...props }: Props) {
  return (
    <div
      className={`bg-superficie border border-borda rounded-card px-4 py-3.5 ${
        ativo ? "bg-superficie-2 border-2 border-ouro shadow-[0_0_0_2px_rgba(231,196,90,0.2)_inset]" : ""
      } ${className}`}
      {...props}
    />
  );
}
