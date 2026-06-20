import { useApp } from "../store/app";
import { rolarIniciativa } from "../domain/dados";
import { sortByInitiative } from "../domain/combat";

export function Iniciativa() {
  const { selecionados, setIniciativaDraft, confirmarIniciativa } = useApp();

  function rolar(id: string, bonus: number) {
    setIniciativaDraft(id, rolarIniciativa(bonus).total);
  }
  function rolarAmeacas() {
    for (const c of selecionados) {
      if (c.origem.tipo !== "pj") rolar(c.id, c.init_bonus ?? 0);
    }
  }

  const ordem = sortByInitiative(selecionados);

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Iniciativa</h2>
        <button className="btn" onClick={rolarAmeacas}>
          🎲 Rolar ameaças
        </button>
      </div>

      <ul>
        {selecionados.map((c) => (
          <li key={c.id}>
            {c.nome_display}{" "}
            <span className="ini">
              Des {(c.init_bonus ?? 0) >= 0 ? "+" : ""}
              {c.init_bonus ?? 0}
            </span>
            <input
              aria-label={`iniciativa ${c.id}`}
              type="number"
              value={c.iniciativa || ""}
              onChange={(e) =>
                setIniciativaDraft(c.id, Number(e.target.value) || 0)
              }
              style={{ width: 72 }}
            />
            <button onClick={() => rolar(c.id, c.init_bonus ?? 0)}>🎲</button>
          </li>
        ))}
      </ul>

      <h3>Ordem</h3>
      <div className="cond-row">
        {ordem.map((c, i) => (
          <span key={c.id} className="cond on">
            {i + 1}. {c.nome_display} {c.iniciativa || "—"}
          </span>
        ))}
      </div>

      <button
        disabled={selecionados.length === 0}
        onClick={confirmarIniciativa}
      >
        Confirmar e ir pro board ▶
      </button>
    </div>
  );
}
