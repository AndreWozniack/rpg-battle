import { useState } from "react";
import type { Combatant } from "../domain/types";
import { useCombat } from "../store/combat";
import { useApp } from "../store/app";
import { isDown, obterStatusCalculado } from "../domain/combat";
import { pvPercent } from "../domain/ui";
import { CONDICOES_T20 } from "../domain/conditions";
import { Button, Card, StatLabel, PvBar, PmBar, CondTag, NumberInput } from "./components";

export function Encontro() {
  const { encounter, next, prev, damage, heal, mana, toggleCond, removeCombatant } = useCombat();
  const finalizarEncontroAtual = useApp((s) => s.finalizarEncontroAtual);

  if (!encounter) return <div className="p-6 italic text-texto-suave opacity-70">Nenhum encontro ativo.</div>;
  const atual = encounter.combatants[encounter.turno_atual_idx];
  const ameacas = encounter.combatants.filter((c) => c.origem.tipo !== "pj");
  const pjs = encounter.combatants.filter((c) => c.origem.tipo === "pj");

  return (
    <div>
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-[22px] text-ouro tracking-wide">
          {encounter.nome ? `${encounter.nome} — ` : ""}Rodada {encounter.rodada}
        </h2>
        <div className="flex gap-2.5">
          <Button onClick={prev}>◀ Anterior</Button>
          <Button onClick={next}>Próximo ▶</Button>
          <Button
            className="text-texto-suave border-borda"
            onClick={() => {
              if (window.confirm("Finalizar este encontro? Ele vai pro histórico da sessão e não pode mais ser editado.")) {
                finalizarEncontroAtual();
              }
            }}
          >
            Finalizar Encontro
          </Button>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap items-start mb-4">
        {encounter.combatants.map((c, i) => (
          <span
            key={c.id}
            className={`text-[13px] px-3 py-1.5 rounded-lg border ${
              i === encounter.turno_atual_idx
                ? "bg-destaque text-ouro border-destaque-borda font-semibold"
                : "border-borda text-texto-suave"
            }`}
          >
            {c.nome_display} {c.iniciativa}
          </span>
        ))}
      </div>

      {atual && (
        <FichaAtual
          c={atual}
          onDamage={(n) => damage(atual.id, n)}
          onHeal={(n) => heal(atual.id, n)}
          onMana={(n) => mana(atual.id, n)}
          onToggleCond={(nome) => toggleCond(atual.id, { nome })}
          onRemove={() => {
            if (window.confirm(`Remover ${atual.nome_display} do encontro?`)) removeCombatant(atual.id);
          }}
        />
      )}

      <div className="grid grid-cols-2 gap-6 mt-5 md:grid-cols-1">
        <div>
          <h3 className="text-ouro text-base mb-2">Ameaças</h3>
          <ul className="list-none m-0 p-0 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {ameacas.map((c) => {
              const calc = obterStatusCalculado(c);
              const temPm = c.pm_max !== undefined && c.pm_max > 0;
              return (
                <Card key={c.id} className="text-sm">
                  <div className="flex items-center gap-2 border-b border-rubi-escuro pb-2">
                    <strong className="flex-1 font-display text-base text-texto truncate">{c.nome_display}</strong>
                    {c.marcador && <StatLabel>{c.marcador}</StatLabel>}
                  </div>

                  <div className="mt-2 text-[12px] text-texto-suave flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span>Def: <strong className="text-texto font-semibold">{calc.defesa}</strong></span>
                    {c.resistencias && <span>RD: <strong className="text-ouro font-semibold">{c.resistencias}</strong></span>}
                  </div>

                  {c.pv_atual !== undefined && c.pv_max !== undefined && (
                    <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                      <PvBar percent={pvPercent(c.pv_atual, c.pv_max)} />
                      <span className="text-xs text-texto-suave whitespace-nowrap">{c.pv_atual}/{c.pv_max}</span>
                      <Button variant="perigo" className="w-9 px-0 text-lg h-8" onClick={() => damage(c.id, 1)}>−</Button>
                      <Button className="w-9 px-0 text-lg h-8 bg-verde border-verde-borda text-white hover:bg-verde" onClick={() => heal(c.id, 1)}>+</Button>
                    </div>
                  )}
                  {temPm && (
                    <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                      <PmBar percent={pvPercent(c.pm_atual!, c.pm_max!)} />
                      <span className="text-xs text-azul whitespace-nowrap">{c.pm_atual}/{c.pm_max}</span>
                    </div>
                  )}
                  {isDown(c) && <span className="[font-variant:small-caps] font-medium text-perigo text-[12px] block mt-1">Inconsciente</span>}

                  {c.condicoes.length > 0 && (
                    <div className="flex gap-1 flex-wrap items-start mt-2 pt-1.5 border-t border-dashed border-borda">
                      {c.condicoes.map((cond) => (
                        <span key={cond.nome} className="text-[10px] px-1.5 py-0.5 rounded bg-destaque text-ouro border border-destaque-borda">
                          {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </ul>
        </div>

        <div>
          <h3 className="text-ouro text-base mb-2">Jogadores</h3>
          <ul className="list-none m-0 p-0 grid grid-cols-[repeat(auto-fill,minmax(200px,1fr))] gap-3">
            {pjs.map((c) => {
              const calc = obterStatusCalculado(c);
              const temPm = c.pm_max !== undefined && c.pm_max > 0;
              return (
                <Card key={c.id} className="text-sm">
                  <div className="flex items-center gap-2 border-b border-rubi-escuro pb-2">
                    <strong className="flex-1 font-display text-base text-texto truncate">{c.nome_display}</strong>
                  </div>

                  <div className="mt-2 text-[12px] text-texto-suave flex flex-wrap gap-x-2.5 gap-y-0.5">
                    <span>PV <strong className="text-texto font-semibold">{c.pv_atual ?? "—"}/{c.pv_max ?? "—"}</strong></span>
                    {temPm && <span>PM <strong className="text-azul font-semibold">{c.pm_atual}/{c.pm_max}</strong></span>}
                    <span>Def: <strong className="text-texto font-semibold">{calc.defesa}</strong></span>
                  </div>

                  {c.condicoes.length > 0 && (
                    <div className="flex gap-1 flex-wrap items-start mt-2 pt-1.5 border-t border-dashed border-borda">
                      {c.condicoes.map((cond) => (
                        <span key={cond.nome} className="text-[10px] px-1.5 py-0.5 rounded bg-destaque text-ouro border border-destaque-borda">
                          {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}

function FichaAtual({ c, onDamage, onHeal, onMana, onToggleCond, onRemove }: {
  c: Combatant;
  onDamage: (n: number) => void;
  onHeal: (n: number) => void;
  onMana: (n: number) => void;
  onToggleCond: (nome: string) => void;
  onRemove: () => void;
}) {
  const [valor, setValor] = useState(1);
  const [condOpen, setCondOpen] = useState(false);
  const temPv = c.pv_atual !== undefined && c.pv_max !== undefined;
  const temPm = c.pm_max !== undefined && c.pm_max > 0;
  const disponiveis = CONDICOES_T20.filter((n) => !c.condicoes.some((x) => x.nome === n));
  const calc = obterStatusCalculado(c);

  return (
    <Card ativo>
      <div className="flex items-center gap-3 border-b border-rubi-escuro pb-2">
        <strong className="flex-1 font-display text-lg text-texto">{c.nome_display}</strong>
        {c.marcador && <StatLabel>{c.marcador}</StatLabel>}
        {c.nd && <StatLabel>ND {c.nd}</StatLabel>}
        <Button variant="ghost" className="h-[34px] w-[34px] p-0" onClick={onRemove} title="remover">✕</Button>
      </div>

      {temPv && (
        <div className="flex items-center gap-2.5 mt-3 flex-wrap">
          <StatLabel muted>PV {c.pv_atual}/{c.pv_max}</StatLabel>
          <PvBar percent={pvPercent(c.pv_atual!, c.pv_max!)} />
          <NumberInput aria-label="valor" min={0} value={valor} onChange={(e) => setValor(Number(e.target.value) || 0)} />
          <Button variant="perigo" className="w-12 px-0 text-xl h-[34px]" onClick={() => onDamage(valor)}>−</Button>
          <Button className="w-12 px-0 text-xl h-[34px] bg-verde border-verde-borda text-white hover:bg-verde" onClick={() => onHeal(valor)}>+</Button>
          {isDown(c) && <span className="[font-variant:small-caps] font-medium text-perigo">Inconsciente/Morrendo</span>}
        </div>
      )}

      {temPm && (
        <div className="flex items-center gap-2.5 mt-3 flex-wrap">
          <StatLabel muted>PM {c.pm_atual}/{c.pm_max}</StatLabel>
          <PmBar percent={pvPercent(c.pm_atual!, c.pm_max!)} />
          <Button variant="ghost" className="w-12 px-0 text-xl h-[34px] border-borda text-texto-suave" onClick={() => onMana(-valor)}>−</Button>
          <Button className="w-12 px-0 text-xl h-[34px] bg-azul border-azul-borda text-white hover:bg-azul" onClick={() => onMana(valor)}>+</Button>
        </div>
      )}

      <div className="mt-2.5 pt-2 border-t border-rubi-escuro text-[13px] text-texto-suave flex flex-wrap gap-x-3 gap-y-1">
        {c.defesa !== undefined && (
          <StatLabel>
            Defesa:{" "}
            {calc.defesa !== c.defesa ? (
              <span>
                <span className="line-through opacity-60 mr-1">{c.defesa}</span>
                <strong className="text-ouro font-bold">{calc.defesa}</strong>
              </span>
            ) : (
              c.defesa
            )}
          </StatLabel>
        )}
        {c.fort !== undefined && (
          <StatLabel>
            Fort:{" "}
            {calc.fort !== c.fort ? (
              <span>
                <span className="line-through opacity-60 mr-1">+{c.fort}</span>
                <strong className="text-ouro font-bold">+{calc.fort}</strong>
              </span>
            ) : (
              `+${c.fort}`
            )}
          </StatLabel>
        )}
        {c.ref !== undefined && (
          <StatLabel>
            Ref:{" "}
            {calc.ref !== c.ref ? (
              <span>
                <span className="line-through opacity-60 mr-1">+{c.ref}</span>
                <strong className="text-ouro font-bold">{calc.ref === -99 ? "Falha" : `+${calc.ref}`}</strong>
              </span>
            ) : (
              `+${c.ref}`
            )}
          </StatLabel>
        )}
        {c.von !== undefined && (
          <StatLabel>
            Von:{" "}
            {calc.von !== c.von ? (
              <span>
                <span className="line-through opacity-60 mr-1">+{c.von}</span>
                <strong className="text-ouro font-bold">+{calc.von}</strong>
              </span>
            ) : (
              `+${c.von}`
            )}
          </StatLabel>
        )}
        {c.deslocamento && (
          <StatLabel>
            Desloc:{" "}
            {calc.deslocamento !== c.deslocamento ? (
              <span>
                <span className="line-through opacity-60 mr-1">{c.deslocamento}</span>
                <strong className="text-ouro font-bold">{calc.deslocamento}</strong>
              </span>
            ) : (
              c.deslocamento
            )}
          </StatLabel>
        )}
      </div>

      {calc.modificadores.length > 0 && (
        <div className="mt-2 pt-1.5 border-t border-dashed border-borda text-[11px] text-perigo flex flex-col gap-0.5">
          {calc.modificadores.map((m, idx) => (
            <div key={idx} className="flex items-center gap-1">
              <span className="font-bold">⚠️</span> {m}
            </div>
          ))}
        </div>
      )}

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
          <CondicaoAtiva key={cond.nome} combatanteId={c.id} cond={cond} onRemover={() => onToggleCond(cond.nome)} />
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
                    className="w-full text-left px-2.5 py-2 text-sm bg-transparent text-texto border-none rounded-md cursor-pointer hover:bg-rubi-escuro hover:text-white"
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

function CondicaoAtiva({
  combatanteId,
  cond,
  onRemover,
}: {
  combatanteId: string;
  cond: { nome: string; rodadas?: number };
  onRemover: () => void;
}) {
  const setCondRodadas = useCombat((s) => s.setCondRodadas);

  return (
    <span className="inline-flex items-center gap-0.5 bg-destaque text-ouro border border-destaque-borda rounded-lg text-[13px] pl-3 pr-1 py-1">
      <button type="button" className="cursor-pointer bg-transparent border-none text-ouro p-0" onClick={onRemover}>
        {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
      </button>
      <button
        type="button"
        aria-label={`menos rodadas ${cond.nome}`}
        className="w-5 h-5 leading-none cursor-pointer bg-transparent border border-destaque-borda rounded text-ouro"
        onClick={() => setCondRodadas(combatanteId, cond.nome, Math.max(0, (cond.rodadas ?? 0) - 1))}
      >
        −
      </button>
      <button
        type="button"
        aria-label={`mais rodadas ${cond.nome}`}
        className="w-5 h-5 leading-none cursor-pointer bg-transparent border border-destaque-borda rounded text-ouro"
        onClick={() => setCondRodadas(combatanteId, cond.nome, (cond.rodadas ?? 0) + 1)}
      >
        +
      </button>
    </span>
  );
}
