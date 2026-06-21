import { create } from "zustand";
import type { Combatant, Encounter, ConditionTag } from "../domain/types";
import {
  sortByInitiative, nextTurn, prevTurn, applyDamage, applyHeal, applyMana, toggleCondition, setConditionRounds,
} from "../domain/combat";
import { saveEncounter, loadEncontroAtivo } from "../db/encounter";

type IniciarParams = { id: string; sessao_id: string; nome?: string; combatants: Combatant[] };

type CombatState = {
  encounter: Encounter | null;
  iniciar: (params: IniciarParams) => void;
  next: () => void;
  prev: () => void;
  damage: (id: string, amount: number) => void;
  heal: (id: string, amount: number) => void;
  mana: (id: string, amount: number) => void;
  toggleCond: (id: string, cond: ConditionTag) => void;
  setCondRodadas: (id: string, nome: string, rodadas: number) => void;
  setIniciativa: (id: string, value: number) => void;
  removeCombatant: (id: string) => void;
  finalizar: () => void;
  loadAtivo: () => Promise<void>;
};

function persist(e: Encounter | null) {
  if (e) saveEncounter(e).catch((err) => console.error("Falha ao salvar encontro:", err));
}

function mutateCombatant(e: Encounter, id: string, fn: (c: Combatant) => Combatant): Encounter {
  return { ...e, combatants: e.combatants.map((c) => (c.id === id ? fn(c) : c)) };
}

export const useCombat = create<CombatState>((set, get) => ({
  encounter: null,

  iniciar: ({ id, sessao_id, nome, combatants }) => {
    const e: Encounter = {
      id, sessao_id, nome, status: "ativo", rodada: 1, turno_atual_idx: 0,
      combatants: sortByInitiative(combatants),
    };
    set({ encounter: e });
    persist(e);
  },

  next: () => {
    const e = get().encounter;
    if (!e) return;
    const out = nextTurn(e);
    set({ encounter: out });
    persist(out);
  },

  prev: () => {
    const e = get().encounter;
    if (!e) return;
    const out = prevTurn(e);
    set({ encounter: out });
    persist(out);
  },

  damage: (id, amount) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => applyDamage(c, amount));
    set({ encounter: out });
    persist(out);
  },

  heal: (id, amount) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => applyHeal(c, amount));
    set({ encounter: out });
    persist(out);
  },

  mana: (id, amount) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => applyMana(c, amount));
    set({ encounter: out });
    persist(out);
  },

  toggleCond: (id, cond) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => toggleCondition(c, cond));
    set({ encounter: out });
    persist(out);
  },

  setCondRodadas: (id, nome, rodadas) => {
    const e = get().encounter;
    if (!e) return;
    const out = mutateCombatant(e, id, (c) => setConditionRounds(c, nome, rodadas));
    set({ encounter: out });
    persist(out);
  },

  setIniciativa: (id, value) => {
    const e = get().encounter;
    if (!e) return;
    const activeId = e.combatants[e.turno_atual_idx]?.id;
    const updated = mutateCombatant(e, id, (c) => ({ ...c, iniciativa: value }));
    const combatants = sortByInitiative(updated.combatants);
    const turno_atual_idx = Math.max(0, combatants.findIndex((c) => c.id === activeId));
    const out = { ...updated, combatants, turno_atual_idx };
    set({ encounter: out });
    persist(out);
  },

  removeCombatant: (id) => {
    const e = get().encounter;
    if (!e) return;
    const activeId = e.combatants[e.turno_atual_idx]?.id;
    const combatants = e.combatants.filter((c) => c.id !== id);
    const idx =
      activeId === id
        ? Math.min(e.turno_atual_idx, Math.max(0, combatants.length - 1))
        : Math.max(0, combatants.findIndex((c) => c.id === activeId));
    const out = { ...e, combatants, turno_atual_idx: idx };
    set({ encounter: out });
    persist(out);
  },

  finalizar: () => {
    const e = get().encounter;
    if (!e) return;
    persist({ ...e, status: "finalizado" });
    set({ encounter: null });
  },

  loadAtivo: async () => {
    const e = await loadEncontroAtivo();
    set({ encounter: e });
  },
}));
