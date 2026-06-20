import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Montar } from "./Montar";
import { useApp } from "../store/app";

beforeEach(() => {
  useApp.setState({
    fase: "montar",
    selecionados: [],
    players: [{ id: "p1", nome: "Davi", init_bonus: 5, pv_max: 40, defesa: 22 }],
    ameacas: [{ id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3, ataques: [] }],
  });
});

describe("Montar", () => {
  it("adiciona PJ ao draft", () => {
    render(<Montar />);
    fireEvent.click(screen.getByText(/adicionar Davi/i));
    expect(useApp.getState().selecionados).toHaveLength(1);
  });
  
  it("vai pra iniciativa", () => {
    useApp.getState().adicionarSelecionado({ id: "c1", nome_display: "Davi", origem: { tipo: "pj" }, iniciativa: 0, condicoes: [] });
    render(<Montar />);
    fireEvent.click(screen.getByText(/iniciativa/i));
    expect(useApp.getState().fase).toBe("iniciativa");
  });

  it("filtra as ameaças pelo input de busca", () => {
    render(<Montar />);
    const input = screen.getByRole("textbox", { name: /buscar ameaça/i });
    
    // Foca no input para fazer a lista aparecer
    fireEvent.focus(input);
    
    // Inicialmente o Goblin deve estar visível
    expect(screen.getByText("Goblin")).toBeInTheDocument();
    
    // Digita um termo que bate para testar correspondência positiva
    fireEvent.change(input, { target: { value: "gob" } });
    expect(screen.getByText("Goblin")).toBeInTheDocument();
    
    // Digita um termo que não bate
    fireEvent.change(input, { target: { value: "Dragão" } });
    expect(screen.queryByText("Goblin")).not.toBeInTheDocument();
    expect(screen.getByText(/nenhuma ameaça encontrada/i)).toBeInTheDocument();

    // Limpa a busca para confirmar restauração da lista
    fireEvent.change(input, { target: { value: "" } });
    expect(screen.getByText("Goblin")).toBeInTheDocument();
  });
});
