import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { Selecionar } from "./Selecionar";
import { useApp } from "../store/app";

beforeEach(() => {
  useApp.setState({
    tela: "selecionar",
    encontroRascunhoId: "e1",
    sessaoAtualId: "s1",
    selecionados: [],
    players: [{ id: "p1", nome: "Davi", init_bonus: 5, pv_max: 40, defesa: 22 }],
    ameacas: [{ id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3, ataques: [] }],
  });
});

describe("Selecionar", () => {
  it("adiciona PJ ao draft", () => {
    render(<Selecionar />);
    fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
    expect(useApp.getState().selecionados).toHaveLength(1);
  });
  
  it("vai pra iniciativa via store", () => {
    useApp.getState().adicionarSelecionado({ id: "c1", nome_display: "Davi", origem: { tipo: "pj" }, iniciativa: 0, condicoes: [] });
    useApp.getState().navegar("iniciativa");
    expect(useApp.getState().tela).toBe("iniciativa");
  });

  it("filtra as ameaças pelo input de busca", () => {
    render(<Selecionar />);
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
