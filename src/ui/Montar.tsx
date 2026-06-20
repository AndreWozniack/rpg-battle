import { useRef, useState } from "react";
import { useApp } from "../store/app";
import { spawn, pjParaCombatente } from "../domain/combat";
import { filtrarAmeacas } from "../domain/bestiarioBusca";

const genId = () => crypto.randomUUID();

export function Montar() {
  const {
    players,
    ameacas,
    selecionados,
    adicionarSelecionado,
    removerSelecionado,
    setMarcador,
  } = useApp();

  const [qtd, setQtd] = useState<Record<string, number>>({});
  const [buscaAmeaca, setBuscaAmeaca] = useState("");
  const [showOptions, setShowOptions] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  const filteredAmeacas = filtrarAmeacas(ameacas, buscaAmeaca);

  return (
    <div className="montar-layout">
      <section className="panel">
        <h3>👤 Personagens</h3>

        <ul className="list">
          {players.map((p) => {
            const combatente = selecionados.find(
              (c) => c.origem.tipo === "pj" && c.origem.player_id === p.id,
            );

            return (
              <li key={p.id} className="row">
                <span>{p.nome}</span>

                {combatente ? (
                  <button onClick={() => removerSelecionado(combatente.id)}>
                    Remover
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      adicionarSelecionado(pjParaCombatente(p, genId))
                    }
                  >
                    Adicionar
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="panel"
        onFocus={() => setShowOptions(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setShowOptions(false);
          }
        }}
      >
        <h3>🐲 Ameaças</h3>

        <input
          ref={searchInputRef}
          aria-label="Buscar ameaça"
          placeholder="Buscar ameaça..."
          value={buscaAmeaca}
          onChange={(e) => setBuscaAmeaca(e.target.value)}
          className="search"
        />

        {showOptions && filteredAmeacas.length === 0 && (
          <p className="empty">Nenhuma ameaça encontrada</p>
        )}

        {showOptions && filteredAmeacas.length > 0 && (
          <ul className="list scroll">
            {filteredAmeacas.map((m) => (
              <li key={m.id} className="row">
                <span>
                  {m.nome}
                  {m.origem_padrao && (
                    <span className="badge-padrao">padrão</span>
                  )}
                </span>

                <div className="actions">
                  <input
                    type="number"
                    min={1}
                    value={qtd[m.id] ?? 1}
                    onChange={(e) =>
                      setQtd({
                        ...qtd,
                        [m.id]: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />

                  <button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      spawn(m, qtd[m.id] ?? 1, genId).forEach(
                        adicionarSelecionado,
                      );

                      searchInputRef.current?.focus();
                    }}
                  >
                    +
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel batalha-panel">
        <div className="panel-header">
          <h3>⚔️ Na batalha ({selecionados.length})</h3>
        </div>

        <ul className="list scroll">
          {selecionados.map((c) => (
            <li key={c.id} className="battle-row">
              <div>
                <strong>{c.nome_display}</strong>
              </div>

              <div className="battle-actions">
                <input
                  placeholder="token"
                  value={c.marcador ?? ""}
                  onChange={(e) => setMarcador(c.id, e.target.value)}
                />

                <button onClick={() => removerSelecionado(c.id)}>✕</button>
              </div>
            </li>
          ))}
        </ul>

        <button className="primary-action" disabled={selecionados.length === 0}>
          Iniciar iniciativa →
        </button>
      </section>
    </div>
  );
}
