import { create } from "zustand";
import type { Combatant, Monster, Player } from "../domain/types";
import { listPlayers } from "../db/players";
import { listMonsters } from "../db/bestiary";
import { useCombat } from "./combat";

export type Fase = "cadastros" | "montar" | "iniciativa" | "board";

type AppState = {
  fase: Fase;
  players: Player[];
  ameacas: Monster[];
  selecionados: Combatant[];
  irPara: (fase: Fase) => void;
  carregarCadastros: () => Promise<void>;
  adicionarSelecionado: (c: Combatant) => void;
  removerSelecionado: (id: string) => void;
  setMarcador: (id: string, marcador: string) => void;
  setIniciativaDraft: (id: string, value: number) => void;
  confirmarIniciativa: () => void;
  novaBatalha: () => void;
};

export const useApp = create<AppState>((set, get) => ({
  fase: "cadastros",
  players: [],
  ameacas: [],
  selecionados: [],

  irPara: (fase) => set({ fase }),

  carregarCadastros: async () => {
    const [players, ameacas] = await Promise.all([listPlayers(), listMonsters()]);
    set({ players, ameacas });
  },

  adicionarSelecionado: (c) => set({ selecionados: [...get().selecionados, c] }),

  removerSelecionado: (id) =>
    set({ selecionados: get().selecionados.filter((c) => c.id !== id) }),

  setMarcador: (id, marcador) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, marcador } : c)) }),

  setIniciativaDraft: (id, value) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, iniciativa: value } : c)) }),

  confirmarIniciativa: () => {
    useCombat.getState().startEncounter(get().selecionados);
    set({ fase: "board" });
  },

  novaBatalha: () => {
    useCombat.getState().endEncounter();
    set({ fase: "cadastros", selecionados: [] });
  },
}));
