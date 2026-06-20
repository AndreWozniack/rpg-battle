import { useRef, useState } from "react";
import { useApp } from "../store/app";
import { spawn, pjParaCombatente } from "../domain/combat";
import { filtrarAmeacas } from "../domain/bestiarioBusca";
import { Button, Badge, Input, NumberInput } from "./components";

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
    <div className="grid grid-cols-[280px_1fr_340px] gap-4 items-start">
      <section className="bg-superficie border border-borda rounded-card p-4">
        <h3 className="mt-0 mb-3 text-base">👤 Personagens</h3>

        <ul className="list-none m-0 p-0">
          {players.map((p) => {
            const combatente = selecionados.find(
              (c) => c.origem.tipo === "pj" && c.origem.player_id === p.id,
            );

            return (
              <li key={p.id} className="flex justify-between items-center gap-2 py-2 border-b border-borda">
                <span>{p.nome}</span>

                {combatente ? (
                  <Button onClick={() => removerSelecionado(combatente.id)}>
                    Remover
                  </Button>
                ) : (
                  <Button
                    onClick={() =>
                      adicionarSelecionado(pjParaCombatente(p, genId))
                    }
                  >
                    Adicionar
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="bg-superficie border border-borda rounded-card p-4"
        onFocus={() => setShowOptions(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
            setShowOptions(false);
          }
        }}
      >
        <h3 className="mt-0 mb-3 text-base">🐲 Ameaças</h3>

        <Input
          ref={searchInputRef}
          aria-label="Buscar ameaça"
          placeholder="Buscar ameaça..."
          value={buscaAmeaca}
          onChange={(e) => setBuscaAmeaca(e.target.value)}
          className="w-full mb-3"
        />

        {showOptions && filteredAmeacas.length === 0 && (
          <p className="p-6 italic text-texto-suave opacity-70">Nenhuma ameaça encontrada</p>
        )}

        {showOptions && filteredAmeacas.length > 0 && (
          <ul className="list-none m-0 p-0 max-h-[600px] overflow-y-auto">
            {filteredAmeacas.map((m) => (
              <li key={m.id} className="flex justify-between items-center gap-2 py-2 border-b border-borda">
                <span>
                  {m.nome}
                  {m.origem_padrao && <Badge>padrão</Badge>}
                </span>

                <div className="flex gap-2">
                  <NumberInput
                    min={1}
                    value={qtd[m.id] ?? 1}
                    onChange={(e) =>
                      setQtd({
                        ...qtd,
                        [m.id]: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />

                  <Button
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => {
                      spawn(m, qtd[m.id] ?? 1, genId).forEach(
                        adicionarSelecionado,
                      );

                      searchInputRef.current?.focus();
                    }}
                  >
                    +
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="bg-superficie-2 border-2 border-ouro rounded-card p-4 flex flex-col min-h-[700px]">
        <h3 className="mt-0 mb-3 text-base">⚔️ Na batalha ({selecionados.length})</h3>

        <ul className="list-none m-0 p-0 max-h-[600px] overflow-y-auto">
          {selecionados.map((c) => (
            <li key={c.id} className="flex justify-between items-center py-2 border-b border-borda">
              <div>
                <strong>{c.nome_display}</strong>
              </div>

              <div className="flex gap-2">
                <Input
                  placeholder="token"
                  value={c.marcador ?? ""}
                  onChange={(e) => setMarcador(c.id, e.target.value)}
                  className="w-[90px]"
                />

                <Button onClick={() => removerSelecionado(c.id)}>✕</Button>
              </div>
            </li>
          ))}
        </ul>

        <Button
          variant="rubi"
          className="mt-auto w-full font-semibold"
          disabled={selecionados.length === 0}
        >
          Iniciar iniciativa →
        </Button>
      </section>
    </div>
  );
}
