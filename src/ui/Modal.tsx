import type { ReactNode } from "react";

type Props = { titulo: string; onFechar: () => void; children: ReactNode };

export function Modal({ titulo, onFechar, children }: Props) {
  return (
    <div className="modal-backdrop" onClick={onFechar}>
      <div className="modal-painel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h3>{titulo}</h3>
          <button aria-label="fechar" onClick={onFechar}>✕</button>
        </div>
        <div className="modal-corpo">{children}</div>
      </div>
    </div>
  );
}
