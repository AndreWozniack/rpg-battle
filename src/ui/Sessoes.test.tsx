import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

const criarSessao = vi.fn().mockResolvedValue("s-new");
const novoEncontro = vi.fn();
const continuarRascunho = vi.fn();
const retomarAtivo = vi.fn();

vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
}));
vi.mock("../db/sessions", () => ({
  listSessoes: vi.fn().mockResolvedValue([]),
}));
vi.mock("../db/encounter", () => ({
  listEncontrosBySessao: vi.fn().mockResolvedValue([]),
}));

import { Sessoes } from "./Sessoes";
import { useApp } from "../store/app";

beforeEach(() => {
  useApp.setState({
    sessoes: [
      { id: "s1", nome: "Campanha Principal", data: "2026-06-20" },
    ],
    encontrosPorSessao: {
      s1: [
        { id: "e1", sessao_id: "s1", nome: "Emboscada", status: "planejado", rodada: 1, turno_atual_idx: 0, combatants: [] },
        { id: "e2", sessao_id: "s1", nome: "Boss Fight", status: "ativo", rodada: 2, turno_atual_idx: 1, combatants: [{ id: "c1", nome_display: "Orc", origem: { tipo: "avulso" }, iniciativa: 10, condicoes: [] }] },
      ]
    },
    criarSessao: (...a: unknown[]) => criarSessao(...a),
    novoEncontro: (...a: unknown[]) => novoEncontro(...a),
    continuarRascunho: (...a: unknown[]) => continuarRascunho(...a),
    retomarAtivo: (...a: unknown[]) => retomarAtivo(...a),
  });
  criarSessao.mockClear();
  novoEncontro.mockClear();
  continuarRascunho.mockClear();
  retomarAtivo.mockClear();
});

describe("Sessoes", () => {
  it("renderiza lista de sessões e seus encontros com status correto", () => {
    render(<Sessoes />);
    expect(screen.getByText("Campanha Principal")).toBeInTheDocument();
    expect(screen.getByText("Emboscada")).toBeInTheDocument();
    expect(screen.getByText("Planejado")).toBeInTheDocument();
    expect(screen.getByText("Boss Fight")).toBeInTheDocument();
    expect(screen.getByText("Ativo")).toBeInTheDocument();
  });

  it("permite criar nova sessão", async () => {
    render(<Sessoes />);
    const input = screen.getByLabelText(/Nome da Sessão/i);
    fireEvent.change(input, { target: { value: "Sessão Teste" } });
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Criar Sessão" }));
    });
    expect(criarSessao).toHaveBeenCalledWith("Sessão Teste", expect.any(String));
  });

  it("permite criar novo encontro para uma sessão", async () => {
    render(<Sessoes />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "+ Novo Encontro" }));
    });
    expect(novoEncontro).toHaveBeenCalledWith("s1");
  });

  it("permite continuar rascunho de encontro", async () => {
    render(<Sessoes />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Continuar" }));
    });
    expect(continuarRascunho).toHaveBeenCalledWith(
      expect.objectContaining({ id: "e1", status: "planejado" })
    );
  });

  it("permite retomar encontro ativo", async () => {
    render(<Sessoes />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Retomar" }));
    });
    expect(retomarAtivo).toHaveBeenCalledWith(
      expect.objectContaining({ id: "e2", status: "ativo" })
    );
  });
});
