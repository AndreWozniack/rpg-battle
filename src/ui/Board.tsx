import { useState } from "react";
import type { Combatant } from "../domain/types";
import { useCombat } from "../store/combat";
import { useApp } from "../store/app";
import { isDown } from "../domain/combat";
import { pvPercent } from "../domain/ui";
import { CONDICOES_T20 } from "../domain/conditions";
import { Button, Card, StatLabel, PvBar, CondTag, NumberInput } from "./components";

export function Board() {
  const { encounter, next, prev, damage, heal, toggleCond, removeCombatant } = useCombat();
  const novaBatalha = useApp((s) => s.novaBatalha);

  if (!encounter) return <div className="p-6 italic text-texto-suave opacity-70">Nenhuma batalha ativa.</div>;
  const atual = encounter.combatants[encounter.turno_atual_idx];
  const ameacas = encounter.combatants.filter((c) => c.origem.tipo !== "pj");
  const pjs = encounter.combatants.filter((c) => c.origem.tipo === "pj");

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-[22px] text-ouro tracking-wide">Rodada {encounter.rodada}</h2>
        <div className="flex gap-2.5">
          <Button onClick={prev}>◀ Anterior</Button>
          <Button onClick={next}>Próximo ▶</Button>
          <Button className="text-texto-suave border-borda" onClick={novaBatalha}>Nova batalha</Button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap items-start mb-4">
        {encounter.combatants.map((c, i) => (
          <span
            key={c.id}
            className={`text-[13px] px-3 py-1.5 rounded-lg border ${
              i === encounter.turno_atual_idx
                ? "bg-[#3a2a0c] text-ouro border-[#7a5a14]"
                : "border-borda text-texto-suave"
            }`}
          >
            {c.nome_display} {c.iniciativa}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-[1fr_260px] gap-4 mt-4 max-w-[960px] md:grid-cols-1">
        <div>
          {atual && (
            <FichaAtual
              c={atual}
              onDamage={(n) => damage(atual.id, n)}
              onHeal={(n) => heal(atual.id, n)}
              onToggleCond={(nome) => toggleCond(atual.id, { nome })}
              onRemove={() => removeCombatant(atual.id)}
            />
          )}

          <h3 className="mt-4 text-ouro text-base">Ameaças</h3>
          <ul className="list-none m-0 p-0 flex flex-col gap-3.5">
            {ameacas.map((c) => (
              <Card key={c.id}>
                <div className="flex items-center gap-3 border-b border-rubi-escuro pb-2">
                  <strong className="flex-1 font-display text-lg text-[#f0e6d6]">{c.nome_display}</strong>
                  {c.marcador && <StatLabel>{c.marcador}</StatLabel>}
                  <StatLabel>{c.pv_atual}/{c.pv_max}</StatLabel>
                </div>
                {c.pv_atual !== undefined && c.pv_max !== undefined && (
                  <div className="flex items-center gap-2.5 mt-3 flex-wrap">
                    <PvBar percent={pvPercent(c.pv_atual, c.pv_max)} />
                    <Button variant="perigo" className="w-12 px-0 text-xl" onClick={() => damage(c.id, 1)}>−</Button>
                    <Button className="w-12 px-0 text-xl bg-verde border-verde-borda text-white hover:bg-verde" onClick={() => heal(c.id, 1)}>+</Button>
                    {isDown(c) && <span className="[font-variant:small-caps] font-medium text-perigo">Inconsciente</span>}
                  </div>
                )}
              </Card>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-ouro text-base">Jogadores</h3>
          <ul className="list-none m-0 p-0 flex flex-col gap-3.5">
            {pjs.map((c) => (
              <Card key={c.id}>
                <div className="flex items-center gap-3 border-b border-rubi-escuro pb-2">
                  <strong className="flex-1 font-display text-lg text-[#f0e6d6]">{c.nome_display}</strong>
                </div>
                <div className="text-sm text-texto-suave min-w-16">
                  PV {c.pv_atual ?? "—"}/{c.pv_max ?? "—"} · Def {c.defesa ?? "—"}
                </div>
              </Card>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FichaAtual({ c, onDamage, onHeal, onToggleCond, onRemove }: {
  c: Combatant; onDamage: (n: number) => void; onHeal: (n: number) => void; onToggleCond: (nome: string) => void; onRemove: () => void;
}) {
  const [valor, setValor] = useState(1);
  const [condOpen, setCondOpen] = useState(false);
  const temPv = c.pv_atual !== undefined && c.pv_max !== undefined;
  const disponiveis = CONDICOES_T20.filter((n) => !c.condicoes.some((x) => x.nome === n));

  return (
    <Card ativo>
      <div className="flex items-center gap-3 border-b border-rubi-escuro pb-2">
        <strong className="flex-1 font-display text-lg text-[#f0e6d6]">{c.nome_display}</strong>
        {c.marcador && <StatLabel>{c.marcador}</StatLabel>}
        {c.nd && <StatLabel>ND {c.nd}</StatLabel>}
        <Button variant="ghost" className="h-[34px] w-[34px] p-0" onClick={onRemove} title="remover">✕</Button>
      </div>

      {temPv && (
        <div className="flex items-center gap-2.5 mt-3 flex-wrap">
          <StatLabel muted>{c.pv_atual}/{c.pv_max}</StatLabel>
          <PvBar percent={pvPercent(c.pv_atual!, c.pv_max!)} />
          <NumberInput aria-label="valor" min={0} value={valor} onChange={(e) => setValor(Number(e.target.value) || 0)} />
          <Button variant="perigo" className="w-12 px-0 text-xl" onClick={() => onDamage(valor)}>−</Button>
          <Button className="w-12 px-0 text-xl bg-verde border-verde-borda text-white hover:bg-verde" onClick={() => onHeal(valor)}>+</Button>
          {isDown(c) && <span className="[font-variant:small-caps] font-medium text-perigo">Inconsciente/Morrendo</span>}
        </div>
      )}

      <div className="mt-2.5 pt-2 border-t border-rubi-escuro text-[13px] text-texto-suave flex flex-wrap gap-x-3">
        {c.defesa !== undefined && <StatLabel>Defesa {c.defesa}</StatLabel>}
        {c.fort !== undefined && <StatLabel>Fort +{c.fort}</StatLabel>}
        {c.ref !== undefined && <StatLabel>Ref +{c.ref}</StatLabel>}
        {c.von !== undefined && <StatLabel>Von +{c.von}</StatLabel>}
        {c.deslocamento && <StatLabel>Desloc {c.deslocamento}</StatLabel>}
      </div>

      {c.ataques && c.ataques.length > 0 && (
        <ul className="list-none mt-2.5 pt-2 border-t border-rubi-escuro text-[13px] text-texto-suave">
          {c.ataques.map((a, i) => (<li key={i}><b className="text-texto">{a.nome}</b> {a.texto}</li>))}
        </ul>
      )}
      {c.habilidades && c.habilidades.length > 0 && (
        <ul className="list-none mt-2.5 pt-2 border-t border-rubi-escuro text-[13px] text-texto-suave">
          {c.habilidades.map((h, i) => (<li key={i}><b className="text-texto">{h.nome}</b> {h.texto}</li>))}
        </ul>
      )}
      {c.imunidades && (
        <div className="mt-2.5 pt-2 border-t border-rubi-escuro text-[13px] text-texto-suave">
          <StatLabel>Imunidades</StatLabel> {c.imunidades}
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-start mt-3">
        {c.condicoes.map((cond) => (
          <CondTag key={cond.nome} active onClick={() => onToggleCond(cond.nome)}>
            {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
          </CondTag>
        ))}
        <div className="relative">
          <CondTag type="button" aria-label="add condição" onClick={() => setCondOpen((v) => !v)}>
            + condição
          </CondTag>
          {condOpen && (
            <ul className="list-none m-0 mt-1 p-1.5 absolute z-10 min-w-40 max-h-60 overflow-y-auto bg-superficie-2 border border-borda-forte rounded-lg">
              {disponiveis.map((n) => (
                <li key={n} className="m-0">
                  <button
                    type="button"
                    className="w-full text-left px-2.5 py-2 text-sm bg-transparent text-texto border-none rounded-md cursor-pointer hover:bg-rubi-escuro"
                    onClick={() => { onToggleCond(n); setCondOpen(false); }}
                  >
                    {n}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </Card>
  );
}
