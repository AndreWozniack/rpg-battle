import type { ButtonHTMLAttributes, ReactNode } from "react";

export function Badge({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span className={`ml-2 text-xs bg-superficie-2 text-ouro px-1.5 py-0.5 rounded border border-borda-forte ${className}`}>
      {children}
    </span>
  );
}

type CondTagProps = ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean };

export function CondTag({ active = false, className = "", ...props }: CondTagProps) {
  return (
    <button
      className={`text-[13px] px-3 py-1.5 rounded-lg cursor-pointer ${
        active
          ? "bg-destaque text-ouro border border-destaque-borda"
          : "border border-dashed border-borda-forte bg-superficie text-texto-suave"
      } ${className}`}
      {...props}
    />
  );
}
