import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const upsertPlayer = vi.fn().mockResolvedValue(undefined);
vi.mock("../db/players", () => ({
  listPlayers: vi.fn().mockResolvedValue([]),
  upsertPlayer: (...a: unknown[]) => upsertPlayer(...a),
  deletePlayer: vi.fn().mockResolvedValue(undefined),
}));
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: vi.fn().mockResolvedValue(undefined),
  deleteMonster: vi.fn().mockResolvedValue(undefined),
}));

import { Cadastros } from "./Cadastros";

beforeEach(() => upsertPlayer.mockClear());

describe("Cadastros", () => {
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
});
