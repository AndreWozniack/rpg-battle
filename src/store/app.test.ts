import { describe, it, expect, vi, beforeEach } from "vitest";

const upsertSessao = vi.fn().mockResolvedValue(undefined);
const saveEncounter = vi.fn().mockResolvedValue(undefined);

vi.mock("../db/players", () => ({ listPlayers: vi.fn().mockResolvedValue([]) }));
vi.mock("../db/bestiary", () => ({ listMonsters: vi.fn().mockResolvedValue([]) }));
vi.mock("../db/sessions", () => ({
  listSessoes: vi.fn().mockResolvedValue([]),
  upsertSessao: (...a: unknown[]) => upsertSessao(...a),
}));
vi.mock("../db/encounter", () => ({
  listEncontrosBySessao: vi.fn().mockResolvedValue([]),
  saveEncounter: (...a: unknown[]) => saveEncounter(...a),
  loadEncontroAtivo: vi.fn().mockResolvedValue(null),
}));

import { useApp } from "./app";
import { useCombat } from "./combat";
import type { Combatant } from "../domain/types";

function comb(id: string, ini: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa: ini, init_bonus: 0, condicoes: [] };
}

beforeEach(() => {
  useApp.setState({
    tela: "sessoes", selecionados: [], sessoes: [], encontrosPorSessao: {},
    sessaoAtualId: null, encontroRascunhoId: null, nomeEncontroRascunho: "",
  });
  useCombat.setState({ encounter: null });
  upsertSessao.mockClear();
  saveEncounter.mockClear();
});

describe("useApp", () => {
  it("começa em sessoes", () => {
    expect(useApp.getState().tela).toBe("sessoes");
  });

  it("navegar muda a tela", () => {
    useApp.getState().navegar("bestiario");
    expect(useApp.getState().tela).toBe("bestiario");
  });

  it("novoEncontro abre o wizard de seleção pra uma sessão", () => {
    useApp.getState().novoEncontro("s1");
    const s = useApp.getState();
    expect(s.tela).toBe("selecionar");
    expect(s.sessaoAtualId).toBe("s1");
    expect(s.encontroRascunhoId).toBeTruthy();
    expect(s.selecionados).toHaveLength(0);
  });

  it("adicionar/remover combatente no draft", () => {
    useApp.getState().novoEncontro("s1");
    useApp.getState().adicionarSelecionado(comb("a", 10));
    expect(useApp.getState().selecionados).toHaveLength(1);
    useApp.getState().removerSelecionado("a");
    expect(useApp.getState().selecionados).toHaveLength(0);
  });

  it("setIniciativaDraft ajusta o valor de um selecionado", () => {
    useApp.getState().novoEncontro("s1");
    useApp.getState().adicionarSelecionado(comb("a", 0));
    useApp.getState().setIniciativaDraft("a", 17);
    expect(useApp.getState().selecionados[0].iniciativa).toBe(17);
  });

  it("confirmarIniciativa inicia o encontro e vai pra tela de encontro", () => {
    useApp.getState().novoEncontro("s1");
    useApp.getState().adicionarSelecionado(comb("a", 5));
    useApp.getState().adicionarSelecionado(comb("b", 18));
    useApp.getState().confirmarIniciativa();
    expect(useApp.getState().tela).toBe("encontro");
    expect(useCombat.getState().encounter!.combatants.map((c) => c.id)).toEqual(["b", "a"]);
    expect(useCombat.getState().encounter!.status).toBe("ativo");
  });

  it("salvarPlanejado persiste com status planejado e volta pra sessões", async () => {
    useApp.getState().novoEncontro("s1");
    useApp.getState().adicionarSelecionado(comb("a", 0));
    await useApp.getState().salvarPlanejado();
    expect(saveEncounter).toHaveBeenCalledWith(expect.objectContaining({ status: "planejado", sessao_id: "s1" }));
    expect(useApp.getState().tela).toBe("sessoes");
  });

  it("continuarRascunho retoma um encontro planejado na tela de seleção", () => {
    useApp.getState().continuarRascunho({
      id: "e1", sessao_id: "s1", status: "planejado", nome: "Emboscada",
      rodada: 1, turno_atual_idx: 0, combatants: [comb("a", 0)],
    });
    const s = useApp.getState();
    expect(s.tela).toBe("selecionar");
    expect(s.encontroRascunhoId).toBe("e1");
    expect(s.selecionados).toHaveLength(1);
  });

  it("retomarAtivo carrega o encontro ativo direto na tela de encontro", () => {
    useApp.getState().retomarAtivo({
      id: "e1", sessao_id: "s1", status: "ativo", rodada: 2, turno_atual_idx: 0,
      combatants: [comb("a", 10)],
    });
    expect(useApp.getState().tela).toBe("encontro");
    expect(useCombat.getState().encounter!.id).toBe("e1");
  });
});
