import { useState } from "react";
import type { Player, Monster, Attack, Habilidade } from "../domain/types";
import { upsertPlayer } from "../db/players";
import { upsertMonster, deleteMonster } from "../db/bestiary";
import { filtrarAmeacas } from "../domain/bestiarioBusca";
import { useApp } from "../store/app";
import { Modal, Button, Field, Input, NumberInput, Textarea, StatLabel, Badge } from "./components";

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
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-[22px] text-ouro tracking-wide">Cadastros</h2>
      </div>

      <div className="grid grid-cols-2 gap-6 max-w-[840px] md:grid-cols-1">
        <div>
          <h3 className="text-ouro text-base">Personagens</h3>
          <Button variant="rubi" onClick={() => setModal("pj")}>
            + Novo personagem
          </Button>
          <ul className="list-none m-0 p-0 mt-3 flex flex-col gap-2">
            {players.length === 0 && (
              <li className="p-6 italic text-texto-suave opacity-70">Nenhum PJ cadastrado.</li>
            )}
            {players.map((p) => (
              <li key={p.id}>
                {p.nome} <StatLabel>Des +{p.init_bonus}</StatLabel>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h3 className="text-ouro text-base">Ameaças</h3>
          <div className="mb-2">
            <Input
              aria-label="buscar ameaça"
              placeholder="Buscar por nome, tipo ou ND..."
              value={buscaAmeaca}
              onChange={(e) => setBuscaAmeaca(e.target.value)}
              className="w-full box-border"
            />
          </div>
          <Button variant="rubi" onClick={() => setModal("ameaca")}>
            + Nova ameaça
          </Button>
          <ul className="list-none m-0 p-0 mt-3 flex flex-col gap-2">
            {filteredAmeacas.length === 0 && (
              <li className="p-6 italic text-texto-suave opacity-70">Nenhuma ameaça encontrada.</li>
            )}
            {filteredAmeacas.map((m) => (
              <li
                key={m.id}
                className="flex justify-between items-center py-1"
              >
                <span>
                  {m.nome}{" "}
                  <StatLabel>{m.nd ? `ND ${m.nd}` : ""}</StatLabel>
                  {m.origem_padrao && <Badge>Padrão</Badge>}
                </span>
                <div>
                  {m.origem_padrao && (
                    <Button
                      aria-label={`Usar ${m.nome} como base`}
                      className="ml-2"
                      onClick={() => setCloneMonster(m)}
                    >
                      Usar como base
                    </Button>
                  )}
                  {!m.origem_padrao && (
                    <Button
                      aria-label={`excluir ${m.nome}`}
                      className="ml-2"
                      onClick={async () => {
                        await deleteMonster(m.id);
                        await carregarCadastros();
                      }}
                    >
                      excluir
                    </Button>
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
    <div className="flex flex-col gap-3">
      <Field label="Nome">
        <Input
          aria-label="nome do PJ"
          value={nome}
          onChange={(e) => setNome(e.target.value)}
        />
      </Field>
      <Field label="Des (iniciativa)">
        <NumberInput
          aria-label="des do PJ"
          value={des}
          onChange={(e) => setDes(Number(e.target.value) || 0)}
        />
      </Field>
      <Field label="PV">
        <NumberInput
          aria-label="pv do PJ"
          value={pv}
          onChange={(e) =>
            setPv(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </Field>
      <Field label="Defesa">
        <NumberInput
          aria-label="defesa do PJ"
          value={defesa}
          onChange={(e) =>
            setDefesa(e.target.value === "" ? "" : Number(e.target.value))
          }
        />
      </Field>
      <Button
        variant="rubi"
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
      </Button>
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
    <div className="flex flex-col gap-3">
      <Field label="Nome">
        <Input
          aria-label="nome da ameaça"
          value={f.nome}
          onChange={(e) => up("nome", e.target.value)}
        />
      </Field>
      <Field label="PV">
        <NumberInput
          aria-label="pv da ameaça"
          value={f.pv}
          onChange={(e) => up("pv", Number(e.target.value) || 0)}
        />
      </Field>
      <Field label="Defesa">
        <NumberInput
          aria-label="defesa da ameaça"
          value={f.defesa}
          onChange={(e) => up("defesa", Number(e.target.value) || 0)}
        />
      </Field>
      <Field label="Des (iniciativa)">
        <NumberInput
          aria-label="des da ameaça"
          value={f.des}
          onChange={(e) => up("des", Number(e.target.value) || 0)}
        />
      </Field>
      <Field label="ND">
        <Input
          aria-label="nd da ameaça"
          value={f.nd}
          onChange={(e) => up("nd", e.target.value)}
        />
      </Field>
      <Field label="Tipo">
        <Input
          aria-label="tipo da ameaça"
          value={f.tipo}
          onChange={(e) => up("tipo", e.target.value)}
        />
      </Field>
      <Field label="Deslocamento">
        <Input
          aria-label="deslocamento da ameaça"
          value={f.desloc}
          onChange={(e) => up("desloc", e.target.value)}
        />
      </Field>
      <Field label="Ataques (um por linha: rótulo / descrição)">
        <Textarea
          aria-label="ataques da ameaça"
          value={f.ataques}
          onChange={(e) => up("ataques", e.target.value)}
        />
      </Field>
      <Field label="Habilidades (uma por linha: rótulo / descrição)">
        <Textarea
          aria-label="habilidades da ameaça"
          value={f.habilidades}
          onChange={(e) => up("habilidades", e.target.value)}
        />
      </Field>
      <Button
        variant="rubi"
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
      </Button>
    </div>
  );
}
