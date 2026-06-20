import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Modal } from "./Modal";

describe("Modal", () => {
  it("mostra título e conteúdo", () => {
    render(<Modal titulo="Novo PJ" onFechar={() => {}}><p>corpo</p></Modal>);
    expect(screen.getByText("Novo PJ")).toBeInTheDocument();
    expect(screen.getByText("corpo")).toBeInTheDocument();
  });
  it("fechar chama onFechar", () => {
    const onFechar = vi.fn();
    render(<Modal titulo="X" onFechar={onFechar}><p>c</p></Modal>);
    fireEvent.click(screen.getByLabelText("fechar"));
    expect(onFechar).toHaveBeenCalled();
  });
});
