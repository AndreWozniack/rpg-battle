import type { ReactNode } from "react";

type Props = { titulo: string; onFechar: () => void; children: ReactNode };

export function Modal({ titulo, onFechar, children }: Props) {
  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={onFechar}>
      <div
        className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto bg-superficie-2 border-2 border-ouro rounded-card"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b-2 border-rubi">
          <h3 className="text-lg text-ouro">{titulo}</h3>
          <button
            aria-label="fechar"
            className="h-9 w-9 bg-superficie text-texto-suave border border-borda-forte rounded-lg cursor-pointer"
            onClick={onFechar}
          >
            ✕
          </button>
        </div>
        <div className="p-4 flex flex-col gap-3">{children}</div>
      </div>
    </div>
  );
}
