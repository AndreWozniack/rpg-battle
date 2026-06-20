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
    <div className="builder">
      <div className="tracker-head">
        <h2>Montar batalha</h2>
      </div>

      <div className="montar-grid">
        <div>
          <h3>Personagens</h3>
          <ul>
            {players.map((p) => (
              <li key={p.id}>
                {p.nome}
                <button
                  onClick={() =>
                    adicionarSelecionado(pjParaCombatente(p, genId))
                  }
                >
                  adicionar {p.nome}
                </button>
              </li>
            ))}
          </ul>
        </div>

        <div
          onFocus={() => setShowOptions(true)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              setShowOptions(false);
            }
          }}
        >
          <h3>Ameaças</h3>

          <input
            ref={searchInputRef}
            aria-label="buscar ameaça"
            placeholder="Buscar por nome, tipo ou ND..."
            value={buscaAmeaca}
            onChange={(e) => setBuscaAmeaca(e.target.value)}
            style={{
              padding: "4px 8px",
              width: "100%",
              marginBottom: 8,
              boxSizing: "border-box",
            }}
          />

          {showOptions && (
            <ul>
              {filteredAmeacas.length === 0 && (
                <li className="empty">Nenhuma ameaça encontrada.</li>
              )}

              {filteredAmeacas.map((m) => (
                <li key={m.id}>
                  <span>
                    {m.nome}
                    {m.origem_padrao && (
                      <span className="badge-padrao">Padrão</span>
                    )}
                  </span>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <input
                      aria-label={`qtd ${m.nome}`}
                      type="number"
                      min={1}
                      value={qtd[m.id] ?? 1}
                      onMouseDown={(e) => e.stopPropagation()}
                      onChange={(e) =>
                        setQtd({
                          ...qtd,
                          [m.id]: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      style={{ width: 64 }}
                    />

                    <button
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        spawn(m, qtd[m.id] ?? 1, genId).forEach(
                          adicionarSelecionado,
                        );

                        // mantém a busca focada
                        searchInputRef.current?.focus();
                        setShowOptions(true);
                      }}
                    >
                      adicionar {m.nome}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="batalha-panel">
        <h3>🗡 Na batalha ({selecionados.length})</h3>

        <ul>
          {selecionados.length === 0 && <li className="empty">Nenhum combatente adicionado.</li>}
          {selecionados.map((c) => (
            <li key={c.id}>
              {c.nome_display}

              <input
                aria-label={`marcador ${c.id}`}
                placeholder="miniatura"
                value={c.marcador ?? ""}
                onChange={(e) => setMarcador(c.id, e.target.value)}
                style={{ width: 120 }}
              />

              <button onClick={() => removerSelecionado(c.id)}>remover</button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
