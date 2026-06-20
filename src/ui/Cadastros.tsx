import { useState } from "react";
import type { Player, Monster, Attack, Habilidade } from "../domain/types";
import { upsertPlayer } from "../db/players";
import { upsertMonster, deleteMonster } from "../db/bestiary";
import { filtrarAmeacas } from "../domain/bestiarioBusca";
import { useApp } from "../store/app";
import { Modal } from "./Modal";

const genId = () => crypto.randomUUID();

function parseLinhas(txt: string): { nome: string; texto: string }[] {
  return txt
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [nome, ...r] = l.split(":");
      return { nome: nome.trim(), texto: r.join(":").trim() };
    });
}

export function Cadastros() {
  const { players, ameacas, carregarCadastros } = useApp();
  const [modal, setModal] = useState<null | "pj" | "ameaca">(null);
  const [buscaAmeaca, setBuscaAmeaca] = useState("");
  const [cloneMonster, setCloneMonster] = useState<Monster | null>(null);
  const filteredAmeacas = filtrarAmeacas(ameacas, buscaAmeaca);

  return (
    <div className="builder">
      <div className="tracker-head">
        <h2>Cadastros</h2>
      </div>

      <div className="cadastros-grid">
        <div>
          <h3>Personagens</h3>
          <button className="btn" onClick={() => setModal("pj")}>
            + Novo personagem
          </button>
          <ul>
            {players.length === 0 && (
              <li className="empty">Nenhum PJ cadastrado.</li>
            )}
            {players.map((p) => (
              <li key={p.id}>
                {p.nome} <span className="ini">Des +{p.init_bonus}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3>Ameaças</h3>
          <div style={{ marginBottom: 8 }}>
            <input
              aria-label="buscar ameaça"
              placeholder="Buscar por nome, tipo ou ND..."
              value={buscaAmeaca}
              onChange={(e) => setBuscaAmeaca(e.target.value)}
              style={{
                padding: "4px 8px",
                width: "100%",
                boxSizing: "border-box",
              }}
            />
          </div>
          <button className="btn" onClick={() => setModal("ameaca")}>
            + Nova ameaça
          </button>
          <ul>
            {filteredAmeacas.length === 0 && (
              <li className="empty">Nenhuma ameaça encontrada.</li>
            )}
            {filteredAmeacas.map((m) => (
              <li
                key={m.id}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "4px 0",
                }}
              >
                <span>
                  {m.nome}{" "}
                  <span className="ini">{m.nd ? `ND ${m.nd}` : ""}</span>
                  {m.origem_padrao && (
                    <span className="badge-padrao">Padrão</span>
                  )}
                </span>
                <div>
                  {m.origem_padrao && (
                    <button
                      aria-label={`Usar ${m.nome} como base`}
                      style={{ marginLeft: 8 }}
                      className="btn"
                      onClick={() => setCloneMonster(m)}
                    >
                      Usar como base
                    </button>
                  )}
                  {!m.origem_padrao && (
                    <button
                      aria-label={`excluir ${m.nome}`}
                      style={{ marginLeft: 8 }}
                      className="btn"
                      onClick={async () => {
                        await deleteMonster(m.id);
                        await carregarCadastros();
                      }}
                    >
                      excluir
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {modal === "pj" && (
        <Modal titulo="Novo personagem" onFechar={() => setModal(null)}>
          <PjForm
            onSalvar={async (p) => {
              await upsertPlayer(p);
              await carregarCadastros();
              setModal(null);
            }}
          />
        </Modal>
      )}
      {modal === "ameaca" && (
        <Modal titulo="Nova ameaça" onFechar={() => setModal(null)}>
          <AmeacaForm
            onSalvar={async (m) => {
              await upsertMonster(m);
              await carregarCadastros();
              setModal(null);
            }}
          />
        </Modal>
      )}
      {cloneMonster && (
        <Modal
          titulo={`Clonar ${cloneMonster.nome}`}
          onFechar={() => setCloneMonster(null)}
        >
          <AmeacaForm
            key={cloneMonster.id}
            initialMonster={cloneMonster}
            onSalvar={async (m) => {
              await upsertMonster(m);
              await carregarCadastros();
              setCloneMonster(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function PjForm({ onSalvar }: { onSalvar: (p: Player) => void }) {
  const [nome, setNome] = useState("");
  const [des, setDes] = useState(0);
  const [pv, setPv] = useState<number | "">("");
  const [defesa, setDefesa] = useState<number | "">("");
  return (
    <div className="bestiary">
      <label>
        Nome{" "}
        <input
          aria-label="nome do PJ"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </label>
      <label>
        Des (iniciativa){" "}
        <input
          aria-label="des do PJ"
          type="number"
          value={des}
          onChange={(e) => setDes(Number(e.target.value) || 0)}
        />
      </label>
      <label>
        PV{" "}
        <input
          aria-label="pv do PJ"
          type="number"
          value={pv}
          onChange={(e) =>
            setPv(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </label>
      <label>
        Defesa{" "}
        <input
          aria-label="defesa do PJ"
          type="number"
          value={defesa}
          onChange={(e) =>
            setDefesa(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </label>
      <button
        onClick={() => {
          if (!nome.trim()) return;
          const p: Player = {
            id: genId(),
            nome: nome.trim(),
            init_bonus: des,
            ...(pv !== "" ? { pv_max: pv } : {}),
            ...(defesa !== "" ? { defesa } : {}),
          };
          onSalvar(p);
        }}
      >
        Salvar PJ
      </button>
    </div>
  );
}

function AmeacaForm({
  initialMonster,
  onSalvar,
}: {
  initialMonster?: Monster;
  onSalvar: (m: Monster) => void;
}) {
  const serializeAtaques = (attacks?: Attack[]) =>
    attacks ? attacks.map((a) => `${a.nome}: ${a.texto}`).join("\n") : "";
  const serializeHabilidades = (habs?: Habilidade[]) =>
    habs ? habs.map((h) => `${h.nome}: ${h.texto}`).join("\n") : "";

  const [f, setF] = useState({
    nome: initialMonster?.nome ?? "",
    pv: initialMonster?.pv_max ?? 1,
    defesa: initialMonster?.defesa ?? 10,
    des: initialMonster?.init_bonus ?? 0,
    nd: initialMonster?.nd ?? "",
    tipo: initialMonster?.tipo ?? "",
    desloc: initialMonster?.deslocamento ?? "",
    ataques: serializeAtaques(initialMonster?.ataques),
    habilidades: serializeHabilidades(initialMonster?.habilidades),
  });

  const up = (k: string, v: unknown) => setF({ ...f, [k]: v });

  return (
    <div className="bestiary">
      <label>
        Nome{" "}
        <input
          aria-label="nome da ameaça"
          value={f.nome}
          onChange={(e) => up("nome", e.target.value)}
        />
      </label>
      <label>
        PV{" "}
        <input
          aria-label="pv da ameaça"
          type="number"
          value={f.pv}
          onChange={(e) => up("pv", Number(e.target.value) || 0)}
        />
      </label>
      <label>
        Defesa{" "}
        <input
          aria-label="defesa da ameaça"
          type="number"
          value={f.defesa}
          onChange={(e) => up("defesa", Number(e.target.value) || 0)}
        />
      </label>
      <label>
        Des (iniciativa){" "}
        <input
          aria-label="des da ameaça"
          type="number"
          value={f.des}
          onChange={(e) => up("des", Number(e.target.value) || 0)}
        />
      </label>
      <label>
        ND{" "}
        <input
          aria-label="nd da ameaça"
          value={f.nd}
          onChange={(e) => up("nd", e.target.value)}
        />
      </label>
      <label>
        Tipo{" "}
        <input
          aria-label="tipo da ameaça"
          value={f.tipo}
          onChange={(e) => up("tipo", e.target.value)}
        />
      </label>
      <label>
        Deslocamento{" "}
        <input
          aria-label="deslocamento da ameaça"
          value={f.desloc}
          onChange={(e) => up("desloc", e.target.value)}
        />
      </label>
      <label>
        Ataques (um por linha: rótulo / descrição){" "}
        <textarea
          aria-label="ataques da ameaça"
          value={f.ataques}
          onChange={(e) => up("ataques", e.target.value)}
        />
      </label>
      <label>
        Habilidades (uma por linha: rótulo / descrição){" "}
        <textarea
          aria-label="habilidades da ameaça"
          value={f.habilidades}
          onChange={(e) => up("habilidades", e.target.value)}
        />
      </label>
      <button
        onClick={() => {
          if (!f.nome.trim()) return;
          const ataques: Attack[] = parseLinhas(f.ataques);
          const habilidades: Habilidade[] = parseLinhas(f.habilidades);
          const m: Monster = {
            ...initialMonster,
            id: genId(),
            origem_padrao: false,
            nome: f.nome.trim(),
            pv_max: f.pv,
            defesa: f.defesa,
            init_bonus: f.des,
            ataques,
            habilidades,
            nd: f.nd.trim() || undefined,
            tipo: f.tipo.trim() || undefined,
            deslocamento: f.desloc.trim() || undefined,
          };
          onSalvar(m);
        }}
      >
        Salvar ameaça
      </button>
    </div>
  );
}
