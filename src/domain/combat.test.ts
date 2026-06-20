import { describe, it, expect } from "vitest";
import { sortByInitiative, nextTurn, prevTurn, applyDamage, applyHeal, isDown, toggleCondition, spawn, pjParaCombatente } from "./combat";
import type { Combatant, Encounter, Monster, Player } from "./types";

function c(id: string, iniciativa: number): Combatant {
  return { id, nome_display: id, origem: { tipo: "avulso" }, iniciativa, condicoes: [] };
}

describe("sortByInitiative", () => {
  it("ordena decrescente por iniciativa", () => {
    const out = sortByInitiative([c("a", 5), c("b", 18), c("c", 12)]);
    expect(out.map((x) => x.id)).toEqual(["b", "c", "a"]);
  });

  it("empate mantém ordem de inserção (estável)", () => {
    const out = sortByInitiative([c("a", 10), c("b", 10), c("c", 10)]);
    expect(out.map((x) => x.id)).toEqual(["a", "b", "c"]);
  });

  it("não muta o array de entrada", () => {
    const input = [c("a", 1), c("b", 2)];
    sortByInitiative(input);
    expect(input.map((x) => x.id)).toEqual(["a", "b"]);
  });
});

function enc(idx: number, rodada: number): Encounter {
  return {
    id: "e1",
    rodada,
    turno_atual_idx: idx,
    combatants: [c("a", 3), c("b", 2), c("c", 1)],
  };
}

describe("nextTurn", () => {
  it("avança o índice", () => {
    expect(nextTurn(enc(0, 1)).turno_atual_idx).toBe(1);
  });
  it("no fim da lista volta ao topo e incrementa rodada", () => {
    const out = nextTurn(enc(2, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(2);
  });
});

describe("prevTurn", () => {
  it("volta o índice", () => {
    expect(prevTurn(enc(1, 2)).turno_atual_idx).toBe(0);
  });
  it("no topo volta pro fim e decrementa rodada", () => {
    const out = prevTurn(enc(0, 2));
    expect(out.turno_atual_idx).toBe(2);
    expect(out.rodada).toBe(1);
  });
  it("não decrementa rodada abaixo de 1", () => {
    const out = prevTurn(enc(0, 1));
    expect(out.turno_atual_idx).toBe(0);
    expect(out.rodada).toBe(1);
  });
});

function cpv(pv: number, max: number): Combatant {
  return {
    id: "x", nome_display: "x", origem: { tipo: "bestiary", monster_id: "m" },
    iniciativa: 0, pv_atual: pv, pv_max: max, condicoes: [],
  };
}

describe("applyDamage", () => {
  it("reduz o PV", () => {
    expect(applyDamage(cpv(10, 10), 3).pv_atual).toBe(7);
  });
  it("trava em 0 (não fica negativo)", () => {
    expect(applyDamage(cpv(5, 10), 99).pv_atual).toBe(0);
  });
  it("PJ sem PV é no-op", () => {
    const pj: Combatant = { id: "p", nome_display: "p", origem: { tipo: "pj" }, iniciativa: 0, condicoes: [] };
    expect(applyDamage(pj, 5).pv_atual).toBeUndefined();
  });
});

describe("applyHeal", () => {
  it("aumenta o PV", () => {
    expect(applyHeal(cpv(2, 10), 3).pv_atual).toBe(5);
  });
  it("trava no PV máximo", () => {
    expect(applyHeal(cpv(8, 10), 99).pv_atual).toBe(10);
  });
  it("cura tira do 0", () => {
    expect(applyHeal(cpv(0, 10), 4).pv_atual).toBe(4);
  });
});

describe("isDown", () => {
  it("true quando PV é 0", () => {
    expect(isDown(cpv(0, 10))).toBe(true);
  });
  it("false quando PV > 0", () => {
    expect(isDown(cpv(1, 10))).toBe(false);
  });
});

describe("toggleCondition", () => {
  const base = cpv(10, 10);
  it("adiciona condição ausente", () => {
    const out = toggleCondition(base, { nome: "Atordoado" });
    expect(out.condicoes).toEqual([{ nome: "Atordoado" }]);
  });
  it("remove condição já presente (mesmo nome)", () => {
    const withCond = { ...base, condicoes: [{ nome: "Atordoado", rodadas: 2 }] };
    expect(toggleCondition(withCond, { nome: "Atordoado" }).condicoes).toEqual([]);
  });
  it("preserva outras condições", () => {
    const withCond = { ...base, condicoes: [{ nome: "Caído" }] };
    const out = toggleCondition(withCond, { nome: "Cego" });
    expect(out.condicoes.map((x) => x.nome)).toEqual(["Caído", "Cego"]);
  });
});

const goblin: Monster = {
  id: "m-goblin", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
  ataques: [{ nome: "Adaga", texto: "+4, 1d4+1" }],
};

describe("spawn", () => {
  it("cria N combatentes com nomes sequenciais", () => {
    const out = spawn(goblin, 3, () => "id");
    expect(out.map((x) => x.nome_display)).toEqual(["Goblin 1", "Goblin 2", "Goblin 3"]);
  });
  it("copia PV/Defesa/ataques e marca origem bestiary", () => {
    const [g] = spawn(goblin, 1, () => "id-1");
    expect(g.pv_atual).toBe(9);
    expect(g.pv_max).toBe(9);
    expect(g.defesa).toBe(14);
    expect(g.iniciativa).toBe(0);
    expect(g.origem).toEqual({ tipo: "bestiary", monster_id: "m-goblin" });
    expect(g.ataques).toEqual([{ nome: "Adaga", texto: "+4, 1d4+1" }]);
  });
  it("N=1 usa nome sem sufixo numérico", () => {
    const [g] = spawn(goblin, 1, () => "id-1");
    expect(g.nome_display).toBe("Goblin");
  });
});

describe("spawn (ficha rica)", () => {
  it("copia init_bonus e campos ricos da ameaça", () => {
    const m = {
      id: "m1", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
      ataques: [{ nome: "Adaga", texto: "+4" }],
      deslocamento: "9m", habilidades: [{ nome: "Faro", texto: "fareja" }],
    };
    const [c] = spawn(m, 1, () => "id");
    expect(c.init_bonus).toBe(3);
    expect(c.deslocamento).toBe("9m");
    expect(c.habilidades).toEqual([{ nome: "Faro", texto: "fareja" }]);
  });
});

describe("pjParaCombatente", () => {
  const pj: Player = { id: "p1", nome: "Arsenal", init_bonus: 5, pv_max: 45, defesa: 19 };
  it("vira combatente com origem pj e PV cheio", () => {
    const c = pjParaCombatente(pj, () => "cid");
    expect(c.origem).toEqual({ tipo: "pj", player_id: "p1" });
    expect(c.nome_display).toBe("Arsenal");
    expect(c.init_bonus).toBe(5);
    expect(c.pv_atual).toBe(45);
    expect(c.pv_max).toBe(45);
    expect(c.iniciativa).toBe(0);
  });
});
