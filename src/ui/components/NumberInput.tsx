import type { InputHTMLAttributes } from "react";
import { Input } from "./Input";

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, "type">;

export function NumberInput({ className = "", ...props }: Props) {
  return <Input type="number" className={`w-20 text-center ${className}`} {...props} />;
}
