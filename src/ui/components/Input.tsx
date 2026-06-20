import { forwardRef, type InputHTMLAttributes } from "react";

type Props = InputHTMLAttributes<HTMLInputElement>;

export const Input = forwardRef<HTMLInputElement, Props>(function Input(
  { className = "", ...props },
  ref,
) {
  return (
    <input
      ref={ref}
      className={`h-11 px-3 text-[15px] bg-[#1a0f0e] text-texto border border-borda-forte rounded-lg ${className}`}
      {...props}
    />
  );
});
