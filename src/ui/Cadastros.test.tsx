import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { useApp } from "../store/app";

const upsertPlayer = vi.fn().mockResolvedValue(undefined);
const upsertMonster = vi.fn().mockResolvedValue(undefined);

vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
  upsertPlayer: (...a: unknown[]) => upsertPlayer(...a),
  deletePlayer: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: (...a: unknown[]) => upsertMonster(...a),
  deleteMonster: vi.fn().mockResolvedValue(undefined),
}));

import { Cadastros } from "./Cadastros";

beforeEach(() => {
  upsertPlayer.mockClear();
  upsertMonster.mockClear();
  useApp.setState({ players: [], ameacas: [], selecionados: [] });
});

describe("Cadastros", () => {
  it("renderiza o input de busca", () => {
    render(<Cadastros />);
    expect(screen.getByPlaceholderText(/buscar por nome/i)).toBeInTheDocument();
  });

  it("cria um PJ pelo modal", async () => {
    render(<Cadastros />);
    fireEvent.click(screen.getByText(/novo personagem/i));
    fireEvent.change(screen.getByLabelText(/nome do pj/i), { target: { value: "Davi" } });
    fireEvent.change(screen.getByLabelText(/des do pj/i), { target: { value: "5" } });
    fireEvent.click(screen.getByText(/salvar pj/i));
    await waitFor(() =>
      expect(upsertPlayer).toHaveBeenCalledWith(
        expect.objectContaining({ nome: "Davi", init_bonus: 5 }),
      ),
    );
  });

  it("clona uma ameaça limpando campos opcionais", async () => {
    useApp.setState({
      ameacas: [
        {
          id: "skeleton-id",
          nome: "Esqueleto",
          pv_max: 20,
          defesa: 15,
          init_bonus: 2,
          nd: "1/2",
          tipo: "Morto-vivo",
          deslocamento: "9m",
          ataques: [],
          origem_padrao: true,
        },
      ],
    });

    render(<Cadastros />);

    // Click "Usar como base"
    fireEvent.click(screen.getByLabelText(/usar esqueleto como base/i));

    // Wait for the modal "Clonar Esqueleto"
    expect(screen.getByText(/clonar esqueleto/i)).toBeInTheDocument();

    // Clear the optional fields
    fireEvent.change(screen.getByLabelText(/nd da ameaça/i), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText(/tipo da ameaça/i), { target: { value: "" } });
    fireEvent.change(screen.getByLabelText(/deslocamento da ameaça/i), { target: { value: "" } });

    // Save
    fireEvent.click(screen.getByText(/salvar ameaça/i));

    // Verify it saved the cloned monster with the cleared fields set to undefined
    await waitFor(() => {
      expect(upsertMonster).toHaveBeenCalledWith(
        expect.objectContaining({
          nome: "Esqueleto",
          pv_max: 20,
          defesa: 15,
          init_bonus: 2,
          nd: undefined,
          tipo: undefined,
          deslocamento: undefined,
          origem_padrao: false,
        }),
      );
    });
  });
});

