import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const upsert = vi.fn().mockResolvedValue(undefined);
vi.mock("../db/bestiary", () => ({
  listMonsters: vi.fn().mockResolvedValue([]),
  upsertMonster: (...a: unknown[]) => upsert(...a),
  deleteMonster: vi.fn().mockResolvedValue(undefined),
}));

import { Bestiary } from "./Bestiary";

beforeEach(() => upsert.mockClear());

describe("Bestiary", () => {
  it("cria um monstro pelo formulário", async () => {
    render(<Bestiary />);
    fireEvent.change(screen.getByLabelText(/nome/i), { target: { value: "Orc" } });
    fireEvent.change(screen.getByLabelText(/^pv/i), { target: { value: "15" } });
    fireEvent.change(screen.getByLabelText(/defesa/i), { target: { value: "16" } });
    fireEvent.click(screen.getByText(/salvar monstro/i));
    await waitFor(() =>
      expect(upsert).toHaveBeenCalledWith(
        expect.objectContaining({ nome: "Orc", pv_max: 15, defesa: 16 }),
      ),
    );
  });
});
