import type { ButtonHTMLAttributes } from "react";

type Variant = "rubi" | "ouro" | "perigo" | "ghost";

const variantClasses: Record<Variant, string> = {
  rubi: "bg-rubi text-white border-ouro hover:bg-rubi-escuro",
  ouro: "bg-transparent text-ouro border-ouro hover:bg-superficie-2",
  perigo: "bg-rubi-escuro text-white border-borda-forte hover:bg-rubi",
  ghost: "bg-superficie text-texto border-borda-forte hover:bg-superficie-2",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant };

export function Button({ variant = "ghost", className = "", ...props }: Props) {
  return (
    <button
      className={`h-11 px-4 inline-flex items-center justify-center gap-2 rounded-lg border text-[15px] font-medium cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}
