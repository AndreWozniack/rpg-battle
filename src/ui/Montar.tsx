import { useState } from "react";
import { useApp } from "../store/app";
import { spawn, pjParaCombatente } from "../domain/combat";

const genId = () => crypto.randomUUID();

export function Montar() {
  const { players, ameacas, selecionados, adicionarSelecionado, removerSelecionado, setMarcador, irPara } = useApp();
  const [qtd, setQtd] = useState<Record<string, number>>({});

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Montar batalha</h2>
        <div className="turn-ctl">
          <button className="end" onClick={() => irPara("cadastros")}>◀ Cadastros</button>
          <button disabled={selecionados.length === 0} onClick={() => irPara("iniciativa")}>Iniciativa ▶</button>
        </div>
      </div>

      <div className="app" style={{ height: "auto", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        <div>
          <h3>Personagens</h3>
          <ul>
            {players.map((p) => (
              <li key={p.id}>
                {p.nome}
                <button onClick={() => adicionarSelecionado(pjParaCombatente(p, genId))}>adicionar {p.nome}</button>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3>Ameaças</h3>
          <ul>
            {ameacas.map((m) => (
              <li key={m.id}>
                {m.nome}
                <input aria-label={`qtd ${m.nome}`} type="number" min={1} value={qtd[m.id] ?? 1}
                  onChange={(e) => setQtd({ ...qtd, [m.id]: Math.max(1, Number(e.target.value) || 1) })} style={{ width: 64 }} />
                <button onClick={() => spawn(m, qtd[m.id] ?? 1, genId).forEach(adicionarSelecionado)}>adicionar {m.nome}</button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <h3>Na batalha ({selecionados.length})</h3>
      <ul>
        {selecionados.map((c) => (
          <li key={c.id}>
            {c.nome_display}
            <input aria-label={`marcador ${c.id}`} placeholder="miniatura" value={c.marcador ?? ""}
              onChange={(e) => setMarcador(c.id, e.target.value)} style={{ width: 120 }} />
            <button onClick={() => removerSelecionado(c.id)}>remover</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
