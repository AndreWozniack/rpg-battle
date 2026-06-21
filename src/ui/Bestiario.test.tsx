import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";

const upsertMonster = vi.fn().mockResolvedValue(undefined);
const deleteMonster = vi.fn().mockResolvedValue(undefined);

vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
  upsertPlayer: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: (...a: unknown[]) => upsertMonster(...a),
  deleteMonster: (...a: unknown[]) => deleteMonster(...a),
}));
vi.mock("../db/sessions", () => ({
  listSessoes: vi.fn().mockResolvedValue([]),
}));
vi.mock("../db/encounter", () => ({
  listEncontrosBySessao: vi.fn().mockResolvedValue([]),
  saveEncounter: vi.fn().mockResolvedValue(undefined),
  loadEncontroAtivo: vi.fn().mockResolvedValue(null),
}));

import { Bestiario } from "./Bestiario";
import { useApp } from "../store/app";

beforeEach(() => {
  vi.spyOn(window, "confirm").mockReturnValue(true);
  useApp.setState({
    ameacas: [
      { id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3, ataques: [], origem_padrao: true },
      { id: "m2", nome: "Dragão", pv_max: 150, defesa: 25, init_bonus: 1, ataques: [], origem_padrao: false },
    ],
  });
  upsertMonster.mockClear();
  deleteMonster.mockClear();
});

describe("Bestiario", () => {
  it("renderiza lista e permite busca", () => {
    render(<Bestiario />);
    expect(screen.getByText("Goblin")).toBeInTheDocument();
    expect(screen.getByText("Dragão")).toBeInTheDocument();

    const input = screen.getByLabelText(/buscar ameaça/i);
    fireEvent.change(input, { target: { value: "gob" } });

    expect(screen.getByText("Goblin")).toBeInTheDocument();
    expect(screen.queryByText("Dragão")).not.toBeInTheDocument();
  });

  it("exclui uma ameaça customizada", async () => {
    render(<Bestiario />);
    const delBtn = screen.getByRole("button", { name: /excluir dragão/i });
    await act(async () => {
      fireEvent.click(delBtn);
    });
    expect(deleteMonster).toHaveBeenCalledWith("m2");
  });

  it("clona uma ameaça padrão", async () => {
    render(<Bestiario />);
    const cloneBtn = screen.getByRole("button", { name: /usar goblin como base/i });
    fireEvent.click(cloneBtn);

    // Modal de clonagem é exibido
    expect(screen.getByText("Clonar Goblin")).toBeInTheDocument();

    // Salva o clone
    await act(async () => {
      fireEvent.click(screen.getByText("Salvar ameaça"));
    });
    expect(upsertMonster).toHaveBeenCalled();
    expect(upsertMonster.mock.calls[0][0].id).not.toBe("m1");
  });

  it("edita uma ameaça customizada mantendo o id", async () => {
    render(<Bestiario />);
    fireEvent.click(screen.getByRole("button", { name: /editar dragão/i }));
    expect(screen.getByText("Editar Dragão")).toBeInTheDocument();
    expect(screen.getByLabelText(/nome da ameaça/i)).toHaveValue("Dragão");

    fireEvent.change(screen.getByLabelText(/nome da ameaça/i), { target: { value: "Dragão Ancião" } });

    await act(async () => {
      fireEvent.click(screen.getByText("Salvar ameaça"));
    });

    expect(upsertMonster).toHaveBeenCalledWith(
      expect.objectContaining({ id: "m2", nome: "Dragão Ancião" })
    );
  });
});
