import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

const upsertPlayer = vi.fn().mockResolvedValue(undefined);
const deletePlayer = vi.fn().mockResolvedValue(undefined);

vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
  upsertPlayer: (...a: unknown[]) => upsertPlayer(...a),
  deletePlayer: (...a: unknown[]) => deletePlayer(...a),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../db/sessions", () => ({
  listSessoes: vi.fn().mockResolvedValue([]),
}));
vi.mock("../db/encounter", () => ({
  listEncontrosBySessao: vi.fn().mockResolvedValue([]),
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadEncontroAtivo: vi.fn().mockResolvedValue(null),
}));

import { Personagens } from "./Personagens";
import { useApp } from "../store/app";

beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  useApp.setState({
    players: [
      { id: "p1", nome: "Davi", init_bonus: 5, pv_max: 40, defesa: 22 },
    ],
  });
  upsertPlayer.mockClear();
  deletePlayer.mockClear();
});

describe("Personagens", () => {
  it("renderiza lista de personagens", () => {
    render(<Personagens />);
    expect(screen.getByText("Davi")).toBeInTheDocument();
    expect(screen.getByText("Des +5")).toBeInTheDocument();
    expect(screen.getByText("PV 40")).toBeInTheDocument();
    expect(screen.getByText("Defesa 22")).toBeInTheDocument();
  });

  it("cria um PJ pelo modal", async () => {
    render(<Personagens />);
    
    // Abre o modal
    fireEvent.click(screen.getByText("+ Novo personagem"));
    
    // Preenche os campos
    fireEvent.change(screen.getByLabelText(/nome do PJ/i), { target: { value: "Arthur" } });
    fireEvent.change(screen.getByLabelText(/des do PJ/i), { target: { value: "3" } });
    fireEvent.change(screen.getByLabelText(/pv do PJ/i), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText(/defesa do PJ/i), { target: { value: "15" } });
    
    // Salva
    await act(async () => {
      fireEvent.click(screen.getByText(/Salvar PJ/i));
    });
    
    expect(upsertPlayer).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: "Arthur",
        init_bonus: 3,
        pv_max: 25,
        defesa: 15,
      })
    );
  });

  it("salva ficha rica do PJ (PM, Fort/Ref/Von, perícias, ataques)", async () => {
    render(<Personagens />);

    fireEvent.click(screen.getByText("+ Novo personagem"));

    fireEvent.change(screen.getByLabelText(/nome do PJ/i), { target: { value: "Léa" } });
    fireEvent.change(screen.getByLabelText(/^pm do PJ/i), { target: { value: "18" } });
    fireEvent.change(screen.getByLabelText(/fort do PJ/i), { target: { value: "4" } });
    fireEvent.change(screen.getByLabelText(/^ref do PJ/i), { target: { value: "6" } });
    fireEvent.change(screen.getByLabelText(/von do PJ/i), { target: { value: "2" } });
    fireEvent.change(screen.getByLabelText(/pericias do PJ/i), { target: { value: "Luta +9" } });
    fireEvent.change(screen.getByLabelText(/ataques do PJ/i), { target: { value: "Espada: +8, 1d8+4" } });
    fireEvent.change(screen.getByLabelText(/habilidades pj/i), { target: { value: "Golpe Especial: 1x/cena" } });

    await act(async () => {
      fireEvent.click(screen.getByText(/Salvar PJ/i));
    });

    expect(upsertPlayer).toHaveBeenCalledWith(
      expect.objectContaining({
        nome: "Léa",
        pm_max: 18,
        fort: 4,
        ref: 6,
        von: 2,
        pericias: "Luta +9",
        ataques: [{ nome: "Espada", texto: "+8, 1d8+4" }],
        habilidades: [{ nome: "Golpe Especial", texto: "1x/cena" }],
      })
    );
  });

  it("edita um PJ existente mantendo o id", async () => {
    render(<Personagens />);

    fireEvent.click(screen.getByRole("button", { name: /editar davi/i }));
    expect(screen.getByLabelText(/nome do PJ/i)).toHaveValue("Davi");

    fireEvent.change(screen.getByLabelText(/nome do PJ/i), { target: { value: "David" } });

    await act(async () => {
      fireEvent.click(screen.getByText(/Salvar PJ/i));
    });

    expect(upsertPlayer).toHaveBeenCalledWith(
      expect.objectContaining({ id: "p1", nome: "David" })
    );
  });

  it("exclui um PJ", async () => {
    render(<Personagens />);
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /excluir davi/i }));
    });
    expect(deletePlayer).toHaveBeenCalledWith("p1");
  });
});
