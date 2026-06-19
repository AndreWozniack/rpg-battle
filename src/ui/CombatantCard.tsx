import { useState } from "react";
import type { Combatant, ConditionTag } from "../domain/types";
import { isDown } from "../domain/combat";
import { pvPercent } from "../domain/ui";
import { CONDICOES_T20 } from "../domain/conditions";

type Props = {
  combatant: Combatant;
  ativo: boolean;
  onDamage: (n: number) => void;
  onHeal: (n: number) => void;
  onToggleCond: (cond: ConditionTag) => void;
  onRemove: () => void;
};

export function CombatantCard({ combatant, ativo, onDamage, onHeal, onToggleCond, onRemove }: Props) {
  const [valor, setValor] = useState(1);
  const [condOpen, setCondOpen] = useState(false);
  const c = combatant;
  const temPv = c.pv_atual !== undefined && c.pv_max !== undefined;
  const condDisponiveis = CONDICOES_T20.filter((nome) => !c.condicoes.some((cond) => cond.nome === nome));

  return (
    <div className={ativo ? "card card-ativo" : "card"}>
      <div className="card-head">
        <strong>{c.nome_display}</strong>
        <span className="ini">init {c.iniciativa}</span>
        {c.defesa !== undefined && <span className="def">Def {c.defesa}</span>}
        <button onClick={onRemove} title="remover">✕</button>
      </div>

      {temPv && (
        <div className="pv-row">
          <span className="pv">{c.pv_atual}/{c.pv_max}</span>
          <div className="pv-bar">
            <div className="pv-bar-fill" style={{ width: `${pvPercent(c.pv_atual!, c.pv_max!)}%` }} />
          </div>
          <input
            aria-label="valor" type="number" min={0} value={valor}
            onChange={(e) => setValor(Number(e.target.value) || 0)}
          />
          <button className="btn-dano" onClick={() => onDamage(valor)}>−</button>
          <button className="btn-cura" onClick={() => onHeal(valor)}>+</button>
          {isDown(c) && <span className="badge-down">Inconsciente/Morrendo</span>}
        </div>
      )}

      <div className="cond-row">
        {c.condicoes.map((cond) => (
          <button key={cond.nome} className="cond on" onClick={() => onToggleCond(cond)}>
            {cond.nome}{cond.rodadas ? ` (${cond.rodadas})` : ""}
          </button>
        ))}
        <div className="cond-add">
          <button type="button" aria-label="add condição" onClick={() => setCondOpen((v) => !v)}>
            + condição
          </button>
          {condOpen && (
            <ul className="cond-options">
              {condDisponiveis.map((nome) => (
                <li key={nome}>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleCond({ nome });
                      setCondOpen(false);
                    }}
                  >
                    {nome}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {c.ataques && c.ataques.length > 0 && (
        <ul className="ataques">
          {c.ataques.map((a, i) => (
            <li key={i}><b>{a.nome}</b> {a.texto}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
