import { useState } from "react";
import type { Combatant } from "../domain/types";
import { useCombat } from "../store/combat";
import { useApp } from "../store/app";
import { isDown } from "../domain/combat";
import { pvPercent } from "../domain/ui";
import { CONDICOES_T20 } from "../domain/conditions";

export function Board() {
  const { encounter, next, prev, damage, heal, toggleCond, removeCombatant } = useCombat();
  const novaBatalha = useApp((s) => s.novaBatalha);

  if (!encounter) return <div className="empty">Nenhuma batalha ativa.</div>;
  const atual = encounter.combatants[encounter.turno_atual_idx];
  const ameacas = encounter.combatants.filter((c) => c.origem.tipo !== "pj");
  const pjs = encounter.combatants.filter((c) => c.origem.tipo === "pj");

  return (
    <div>
      <div className="tracker-head">
        <h2>Rodada {encounter.rodada}</h2>
        <div className="turn-ctl">
          <button onClick={prev}>◀ Anterior</button>
          <button onClick={next}>Próximo ▶</button>
          <button className="end" onClick={novaBatalha}>Nova batalha</button>
        </div>
      </div>

      <div className="cond-row">
        {encounter.combatants.map((c, i) => (
          <span key={c.id} className={i === encounter.turno_atual_idx ? "cond on" : "cond"} style={{ border: "1px solid var(--cor-borda)" }}>
            {c.nome_display} {c.iniciativa}
          </span>
        ))}
      </div>

      <div className="app" style={{ height: "auto", gridTemplateColumns: "1fr 260px", gap: 16, marginTop: 16 }}>
        <div>
          {atual && <FichaAtual c={atual} onDamage={(n) => damage(atual.id, n)} onHeal={(n) => heal(atual.id, n)} onToggleCond={(nome) => toggleCond(atual.id, { nome })} onRemove={() => removeCombatant(atual.id)} />}

          <h3 style={{ marginTop: 16 }}>Ameaças</h3>
          <ul className="combatant-list">
            {ameacas.map((c) => (
              <li key={c.id} className="card">
                <div className="card-head">
                  <strong>{c.nome_display}</strong>
                  {c.marcador && <span className="ini">{c.marcador}</span>}
                  <span className="ini">{c.pv_atual}/{c.pv_max}</span>
                </div>
                {c.pv_atual !== undefined && c.pv_max !== undefined && (
                  <div className="pv-row">
                    <div className="pv-bar"><div className="pv-bar-fill" style={{ width: `${pvPercent(c.pv_atual, c.pv_max)}%` }} /></div>
                    <button className="btn-dano" onClick={() => damage(c.id, 1)}>−</button>
                    <button className="btn-cura" onClick={() => heal(c.id, 1)}>+</button>
                    {isDown(c) && <span className="badge-down">Inconsciente</span>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Jogadores</h3>
          <ul className="combatant-list">
            {pjs.map((c) => (
              <li key={c.id} className="card">
                <div className="card-head"><strong>{c.nome_display}</strong></div>
                <div className="pv">PV {c.pv_atual ?? "—"}/{c.pv_max ?? "—"} · Def {c.defesa ?? "—"}</div>
              </li>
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
    <div className="card card-ativo">
      <div className="card-head">
        <strong>{c.nome_display}</strong>
        {c.marcador && <span className="ini">{c.marcador}</span>}
        {c.nd && <span className="def">ND {c.nd}</span>}
        <button onClick={onRemove} title="remover">✕</button>
      </div>

      {temPv && (
        <div className="pv-row">
          <span className="pv">{c.pv_atual}/{c.pv_max}</span>
          <div className="pv-bar"><div className="pv-bar-fill" style={{ width: `${pvPercent(c.pv_atual!, c.pv_max!)}%` }} /></div>
          <input aria-label="valor" type="number" min={0} value={valor} onChange={(e) => setValor(Number(e.target.value) || 0)} />
          <button className="btn-dano" onClick={() => onDamage(valor)}>−</button>
          <button className="btn-cura" onClick={() => onHeal(valor)}>+</button>
          {isDown(c) && <span className="badge-down">Inconsciente/Morrendo</span>}
        </div>
      )}

      <div className="ataques">
        {c.defesa !== undefined && <span className="def" style={{ marginRight: 12 }}>Defesa {c.defesa}</span>}
        {c.fort !== undefined && <span className="def" style={{ marginRight: 12 }}>Fort +{c.fort}</span>}
        {c.ref !== undefined && <span className="def" style={{ marginRight: 12 }}>Ref +{c.ref}</span>}
        {c.von !== undefined && <span className="def" style={{ marginRight: 12 }}>Von +{c.von}</span>}
        {c.deslocamento && <span className="def">Desloc {c.deslocamento}</span>}
      </div>

      {c.ataques && c.ataques.length > 0 && (
        <ul className="ataques">
          {c.ataques.map((a, i) => (<li key={i}><b>{a.nome}</b> {a.texto}</li>))}
        </ul>
      )}
      {c.habilidades && c.habilidades.length > 0 && (
        <ul className="ataques">
          {c.habilidades.map((h, i) => (<li key={i}><b>{h.nome}</b> {h.texto}</li>))}
        </ul>
      )}
      {c.imunidades && <div className="ataques"><span className="def">Imunidades</span> {c.imunidades}</div>}

      <div className="cond-row">
        {c.condicoes.map((cond) => (
          <button key={cond.nome} className="cond on" onClick={() => onToggleCond(cond.nome)}>
            {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
          </button>
        ))}
        <div className="cond-add">
          <button type="button" aria-label="add condição" onClick={() => setCondOpen((v) => !v)}>+ condição</button>
          {condOpen && (
            <ul className="cond-options">
              {disponiveis.map((n) => (
                <li key={n}><button type="button" onClick={() => { onToggleCond(n); setCondOpen(false); }}>{n}</button></li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
