import { useCombat } from "../store/combat";
import { CombatantCard } from "./CombatantCard";

export function Tracker() {
  const { encounter, next, prev, damage, heal, toggleCond, removeCombatant, endEncounter } =
    useCombat();

  if (!encounter) {
    return <div className="empty">Nenhum combate ativo. Monte um na direita.</div>;
  }

  return (
    <div className="tracker">
      <header className="tracker-head">
        <h2>Rodada {encounter.rodada}</h2>
        <div className="turn-ctl">
          <button onClick={prev}>◀ Anterior</button>
          <button onClick={next}>Próximo ▶</button>
          <button className="end" onClick={endEncounter}>Encerrar</button>
        </div>
      </header>

      <ol className="combatant-list">
        {encounter.combatants.map((c, i) => (
          <li key={c.id}>
            <CombatantCard
              combatant={c}
              ativo={i === encounter.turno_atual_idx}
              onDamage={(n) => damage(c.id, n)}
              onHeal={(n) => heal(c.id, n)}
              onToggleCond={(cond) => toggleCond(c.id, cond)}
              onRemove={() => removeCombatant(c.id)}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}
