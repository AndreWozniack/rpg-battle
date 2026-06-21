import { create } from "zustand";
import type { Combatant, Monster, Player, Sessao, Encounter } from "../domain/types";
import { listPlayers } from "../db/players";
import { listMonsters } from "../db/bestiary";
import { listSessoes, upsertSessao } from "../db/sessions";
import { listEncontrosBySessao, saveEncounter } from "../db/encounter";
import { useCombat } from "./combat";

export type Tela = "sessoes" | "bestiario" | "personagens" | "selecionar" | "iniciativa" | "encontro";

const genId = () => crypto.randomUUID();

type AppState = {
  tela: Tela;
  players: Player[];
  ameacas: Monster[];
  selecionados: Combatant[];
  sessoes: Sessao[];
  encontrosPorSessao: Record<string, Encounter[]>;
  sessaoAtualId: string | null;
  encontroRascunhoId: string | null;
  nomeEncontroRascunho: string;

  navegar: (tela: Tela) => void;
  carregarTudo: () => Promise<void>;
  carregarEncontrosDaSessao: (sessaoId: string) => Promise<void>;

  criarSessao: (nome: string, data: string) => Promise<string>;
  novoEncontro: (sessaoId: string) => void;
  continuarRascunho: (encontro: Encounter) => void;
  retomarAtivo: (encontro: Encounter) => void;

  setNomeEncontroRascunho: (nome: string) => void;
  adicionarSelecionado: (c: Combatant) => void;
  removerSelecionado: (id: string) => void;
  setMarcador: (id: string, marcador: string) => void;
  setIniciativaDraft: (id: string, value: number) => void;

  salvarPlanejado: () => Promise<void>;
  confirmarIniciativa: () => void;
  finalizarEncontroAtual: () => Promise<void>;
};

export const useApp = create<AppState>((set, get) => ({
  tela: "sessoes",
  players: [],
  ameacas: [],
  selecionados: [],
  sessoes: [],
  encontrosPorSessao: {},
  sessaoAtualId: null,
  encontroRascunhoId: null,
  nomeEncontroRascunho: "",

  navegar: (tela) => set({ tela }),

  carregarTudo: async () => {
    const [players, ameacas, sessoes] = await Promise.all([
      listPlayers(), listMonsters(), listSessoes(),
    ]);
    set({ players, ameacas, sessoes });
    await Promise.all(sessoes.map((s) => get().carregarEncontrosDaSessao(s.id)));
  },

  carregarEncontrosDaSessao: async (sessaoId) => {
    const encontros = await listEncontrosBySessao(sessaoId);
    set({ encontrosPorSessao: { ...get().encontrosPorSessao, [sessaoId]: encontros } });
  },

  criarSessao: async (nome, data) => {
    const sessao: Sessao = { id: genId(), nome, data };
    await upsertSessao(sessao);
    set({ sessoes: [sessao, ...get().sessoes] });
    return sessao.id;
  },

  novoEncontro: (sessaoId) => {
    set({
      sessaoAtualId: sessaoId,
      encontroRascunhoId: genId(),
      nomeEncontroRascunho: "",
      selecionados: [],
      tela: "selecionar",
    });
  },

  continuarRascunho: (encontro) => {
    set({
      sessaoAtualId: encontro.sessao_id,
      encontroRascunhoId: encontro.id,
      nomeEncontroRascunho: encontro.nome ?? "",
      selecionados: encontro.combatants,
      tela: "selecionar",
    });
  },

  retomarAtivo: (encontro) => {
    useCombat.setState({ encounter: encontro });
    set({ sessaoAtualId: encontro.sessao_id, encontroRascunhoId: encontro.id, tela: "encontro" });
  },

  setNomeEncontroRascunho: (nome) => set({ nomeEncontroRascunho: nome }),

  adicionarSelecionado: (c) => set({ selecionados: [...get().selecionados, c] }),

  removerSelecionado: (id) =>
    set({ selecionados: get().selecionados.filter((c) => c.id !== id) }),

  setMarcador: (id, marcador) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, marcador } : c)) }),

  setIniciativaDraft: (id, value) =>
    set({ selecionados: get().selecionados.map((c) => (c.id === id ? { ...c, iniciativa: value } : c)) }),

  salvarPlanejado: async () => {
    const { encontroRascunhoId, sessaoAtualId, nomeEncontroRascunho, selecionados } = get();
    if (!encontroRascunhoId || !sessaoAtualId) return;
    const e: Encounter = {
      id: encontroRascunhoId, sessao_id: sessaoAtualId, status: "planejado",
      nome: nomeEncontroRascunho.trim() || undefined,
      rodada: 1, turno_atual_idx: 0, combatants: selecionados,
    };
    await saveEncounter(e);
    await get().carregarEncontrosDaSessao(sessaoAtualId);
    set({ tela: "sessoes", sessaoAtualId: null, encontroRascunhoId: null, selecionados: [] });
  },

  confirmarIniciativa: () => {
    const { encontroRascunhoId, sessaoAtualId, nomeEncontroRascunho, selecionados } = get();
    if (!encontroRascunhoId || !sessaoAtualId) return;
    useCombat.getState().iniciar({
      id: encontroRascunhoId, sessao_id: sessaoAtualId,
      nome: nomeEncontroRascunho.trim() || undefined,
      combatants: selecionados,
    });
    set({ tela: "encontro" });
  },

  finalizarEncontroAtual: async () => {
    const sessaoId = get().sessaoAtualId;
    useCombat.getState().finalizar();
    if (sessaoId) await get().carregarEncontrosDaSessao(sessaoId);
    set({ tela: "sessoes", sessaoAtualId: null, encontroRascunhoId: null, selecionados: [] });
  },
}));
