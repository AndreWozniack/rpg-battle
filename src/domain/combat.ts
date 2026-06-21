import type { Combatant, Encounter, ConditionTag, Monster, Player } from "./types";

export function sortByInitiative(combatants: Combatant[]): Combatant[] {
  return combatants
    .map((c, i) => ({ c, i }))
    .sort((a, b) => b.c.iniciativa - a.c.iniciativa || a.i - b.i)
    .map((x) => x.c);
}

export function decrementConditionRounds(c: Combatant): Combatant {
  const condicoes = c.condicoes
    .map((x) => (x.rodadas !== undefined ? { ...x, rodadas: x.rodadas - 1 } : x))
    .filter((x) => x.rodadas === undefined || x.rodadas > 0);
  return condicoes.length === c.condicoes.length && condicoes.every((x, i) => x === c.condicoes[i])
    ? c
    : { ...c, condicoes };
}

export function nextTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atEnd = e.turno_atual_idx >= n - 1;
  return {
    ...e,
    combatants: atEnd ? e.combatants.map(decrementConditionRounds) : e.combatants,
    turno_atual_idx: atEnd ? 0 : e.turno_atual_idx + 1,
    rodada: atEnd ? e.rodada + 1 : e.rodada,
  };
}

export function prevTurn(e: Encounter): Encounter {
  const n = e.combatants.length;
  if (n === 0) return e;
  const atStart = e.turno_atual_idx <= 0;
  if (atStart && e.rodada <= 1) return { ...e, turno_atual_idx: 0, rodada: 1 };
  return {
    ...e,
    turno_atual_idx: atStart ? n - 1 : e.turno_atual_idx - 1,
    rodada: atStart ? e.rodada - 1 : e.rodada,
  };
}

export function applyDamage(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  return { ...c, pv_atual: Math.max(0, c.pv_atual - amount) };
}

export function applyHeal(c: Combatant, amount: number): Combatant {
  if (c.pv_atual === undefined) return c;
  const teto = c.pv_max ?? c.pv_atual + amount;
  return { ...c, pv_atual: Math.min(teto, c.pv_atual + amount) };
}

export function isDown(c: Combatant): boolean {
  return c.pv_atual === 0;
}

export function toggleCondition(c: Combatant, cond: ConditionTag): Combatant {
  const existe = c.condicoes.some((x) => x.nome === cond.nome);
  const condicoes = existe
    ? c.condicoes.filter((x) => x.nome !== cond.nome)
    : [...c.condicoes, cond];
  return { ...c, condicoes };
}

export function setConditionRounds(c: Combatant, nome: string, rodadas: number): Combatant {
  const valor = rodadas > 0 ? rodadas : undefined;
  return {
    ...c,
    condicoes: c.condicoes.map((x) => (x.nome === nome ? { ...x, rodadas: valor } : x)),
  };
}

export function spawn(m: Monster, count: number, genId: () => string): Combatant[] {
  return Array.from({ length: count }, (_, i) => ({
    id: genId(),
    nome_display: count === 1 ? m.nome : `${m.nome} ${i + 1}`,
    origem: { tipo: "bestiary", monster_id: m.id },
    iniciativa: 0,
    init_bonus: m.init_bonus,
    pv_atual: m.pv_max,
    pv_max: m.pv_max,
    pm_atual: m.pm_max ?? 0,
    pm_max: m.pm_max ?? 0,
    defesa: m.defesa,
    ataques: m.ataques,
    habilidades: m.habilidades,
    deslocamento: m.deslocamento,
    fort: m.fort,
    ref: m.ref,
    von: m.von,
    imunidades: m.imunidades,
    resistencias: m.resistencias,
    pericias: m.pericias,
    tipo: m.tipo,
    tamanho: m.tamanho,
    nd: m.nd,
    condicoes: [],
  }));
}

export function pjParaCombatente(p: Player, genId: () => string): Combatant {
  return {
    id: genId(),
    nome_display: p.nome,
    origem: { tipo: "pj", player_id: p.id },
    iniciativa: 0,
    init_bonus: p.init_bonus,
    pv_atual: p.pv_max,
    pv_max: p.pv_max,
    pm_atual: p.pm_max ?? 0,
    pm_max: p.pm_max ?? 0,
    defesa: p.defesa,
    ataques: p.ataques,
    habilidades: p.habilidades,
    fort: p.fort,
    ref: p.ref,
    von: p.von,
    imunidades: p.imunidades,
    resistencias: p.resistencias,
    pericias: p.pericias,
    condicoes: [],
  };
}

export function applyMana(c: Combatant, amount: number): Combatant {
  if (c.pm_atual === undefined) return c;
  const teto = c.pm_max ?? c.pm_atual + amount;
  return { ...c, pm_atual: Math.max(0, Math.min(teto, c.pm_atual + amount)) };
}

export type StatusCalculado = {
  defesa: number;
  fort: number;
  ref: number;
  von: number;
  deslocamento: string;
  modificadores: string[];
};

export function obterStatusCalculado(c: Combatant): StatusCalculado {
  let defesa = c.defesa ?? 10;
  let fort = c.fort ?? 0;
  let ref = c.ref ?? 0;
  let von = c.von ?? 0;
  let deslocCalculado = c.deslocamento ?? "—";
  const modificadores: string[] = [];

  const conds = c.condicoes.map((x) => x.nome.toLowerCase());

  // Indefeso (Defesa = 10, Falha aut. em Reflexos)
  const isIndefeso = conds.includes("indefeso") || conds.includes("paralisado") || conds.includes("inconsciente");
  // Desprevenido (-2 Defesa, -2 Reflexos)
  const isDesprevenido = conds.includes("desprevenido") || conds.includes("cego") || conds.includes("surpreso") || isIndefeso;

  if (isIndefeso) {
    defesa = 10;
    ref = -99;
    modificadores.push("-10 Defesa (definida como 10) por Indefeso/Inconsciente");
    modificadores.push("Falha automática em Reflexos por Indefeso/Inconsciente");
  } else if (isDesprevenido) {
    defesa -= 2;
    ref -= 2;
    modificadores.push("-2 Defesa e Reflexos por Desprevenido/Cego/Surpreso");
  }

  // Vulnerável (-2 Defesa)
  if (conds.includes("vulnerável")) {
    defesa -= 2;
    modificadores.push("-2 Defesa por Vulnerável");
  }

  // Caído (-2 Defesa contra corpo a corpo, -5 nos testes de ataque corpo a corpo)
  if (conds.includes("caído")) {
    defesa -= 2;
    modificadores.push("-2 Defesa contra corpo a corpo por Caído");
    modificadores.push("-5 testes de ataque corpo a corpo por Caído");
  }

  // Atordoado (-2 Defesa, não pode agir)
  if (conds.includes("atordoado")) {
    defesa -= 2;
    modificadores.push("-2 Defesa por Atordoado");
    modificadores.push("Não pode realizar ações por Atordoado");
  }

  // Abalado (-2 perícias/resistências)
  if (conds.includes("abalado") || conds.includes("apavorado")) {
    fort -= 2;
    ref -= 2;
    von -= 2;
    modificadores.push("-2 testes de resistência e perícia por Abalado/Apavorado");
  }

  // Fraco (-2 perícias/resistências)
  if (conds.includes("fraco")) {
    fort -= 2;
    ref -= 2;
    von -= 2;
    modificadores.push("-2 testes de resistência e perícia por Fraco");
  }

  // Exausto (metade deslocamento, -5 defesa/resistências/perícias)
  if (conds.includes("exausto")) {
    defesa -= 5;
    fort -= 5;
    ref -= 5;
    von -= 5;
    modificadores.push("-5 Defesa, resistências e perícias por Exausto");
  }

  // Lento / Exausto (metade deslocamento)
  const isLento = conds.includes("lento") || conds.includes("exausto");
  if (isLento && c.deslocamento && c.deslocamento !== "—") {
    const match = c.deslocamento.match(/^(\d+(\.\d+)?)/);
    if (match) {
      const val = parseFloat(match[1]);
      const metade = Math.max(1.5, val / 2);
      // Replaces the first number + optional 'm'
      const restOfDesloc = c.deslocamento.replace(/^(\d+(\.\d+)?)\s*m?/, "").trim();
      deslocCalculado = `${metade}m` + (restOfDesloc ? ` ${restOfDesloc}` : "");
      modificadores.push("Deslocamento reduzido à metade por Lento/Exausto");
    } else {
      deslocCalculado = c.deslocamento + " (metade)";
      modificadores.push("Deslocamento reduzido à metade por Lento/Exausto");
    }
  }

  // Ofuscado (-2 ataque e percepção)
  if (conds.includes("ofuscado")) {
    modificadores.push("-2 em testes de ataque e Percepção por Ofuscado");
  }

  // Sangrando
  if (conds.includes("sangrando")) {
    modificadores.push("Sofre 1d6 de dano de sangramento no início do turno");
  }

  return {
    defesa,
    fort,
    ref,
    von,
    deslocamento: deslocCalculado,
    modificadores,
  };
}
