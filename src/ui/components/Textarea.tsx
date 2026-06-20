import type { TextareaHTMLAttributes } from "react";

type Props = TextareaHTMLAttributes<HTMLTextAreaElement>;

export function Textarea({ className = "", ...props }: Props) {
  return (
    <textarea
      className={`min-h-[88px] px-3 py-2 text-[15px] bg-[#1a0f0e] text-texto border border-borda-forte rounded-lg resize-y ${className}`}
      {...props}
    />
  );
}
