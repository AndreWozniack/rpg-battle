import { useState } from "react";
import type { Monster, Attack, Habilidade } from "../domain/types";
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

type FormState =
  | { mode: "novo" }
  | { mode: "editar"; monster: Monster }
  | { mode: "clonar"; monster: Monster }
  | null;

export function Bestiario() {
  const { ameacas, carregarTudo } = useApp();
  const [form, setForm] = useState<FormState>(null);
  const [buscaAmeaca, setBuscaAmeaca] = useState("");
  const filteredAmeacas = filtrarAmeacas(ameacas, buscaAmeaca);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-[22px] text-ouro tracking-wide">Bestiário</h2>
        <Button variant="rubi" onClick={() => setForm({ mode: "novo" })}>
          + Nova ameaça
        </Button>
      </div>

      <div className="mb-4 max-w-[600px]">
        <Input
          aria-label="buscar ameaça"
          placeholder="Buscar por nome, tipo ou ND..."
          value={buscaAmeaca}
          onChange={(e) => setBuscaAmeaca(e.target.value)}
          className="w-full box-border"
        />
      </div>

      <div className="max-w-[600px]">
        <ul className="list-none m-0 p-0 flex flex-col gap-2">
          {filteredAmeacas.length === 0 && (
            <li className="p-6 italic text-texto-suave opacity-70 bg-superficie border border-borda rounded-card text-center">
              Nenhuma ameaça encontrada.
            </li>
          )}
          {filteredAmeacas.map((m) => (
            <li
              key={m.id}
              className="flex justify-between items-center py-2 px-3 bg-superficie border border-borda rounded-lg"
            >
              <span>
                <strong className="font-semibold">{m.nome}</strong>{" "}
                {m.nd && <StatLabel>ND {m.nd}</StatLabel>}{" "}
                {m.tipo && <StatLabel>{m.tipo}</StatLabel>}
                {m.origem_padrao && <Badge className="ml-1">Padrão</Badge>}
              </span>
              <div className="flex gap-2">
                {m.origem_padrao && (
                  <Button
                    aria-label={`Usar ${m.nome} como base`}
                    onClick={() => setForm({ mode: "clonar", monster: m })}
                  >
                    Usar como base
                  </Button>
                )}
                {!m.origem_padrao && (
                  <>
                    <Button
                      aria-label={`editar ${m.nome}`}
                      onClick={() => setForm({ mode: "editar", monster: m })}
                    >
                      Editar
                    </Button>
                    <Button
                      aria-label={`excluir ${m.nome}`}
                      onClick={async () => {
                        if (!window.confirm(`Excluir a ameaça "${m.nome}"?`)) return;
                        await deleteMonster(m.id);
                        await carregarTudo();
                      }}
                    >
                      Excluir
                    </Button>
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>

      {form && (
        <Modal
          titulo={
            form.mode === "editar"
              ? `Editar ${form.monster.nome}`
              : form.mode === "clonar"
                ? `Clonar ${form.monster.nome}`
                : "Nova ameaça"
          }
          onFechar={() => setForm(null)}
        >
          <AmeacaForm
            key={form.mode === "novo" ? "novo" : form.monster.id}
            initialMonster={form.mode === "novo" ? undefined : form.monster}
            manterId={form.mode === "editar"}
            onSalvar={async (m) => {
              await upsertMonster(m);
              await carregarTudo();
              setForm(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function AmeacaForm({
  initialMonster,
  manterId,
  onSalvar,
}: {
  initialMonster?: Monster;
  manterId?: boolean;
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
            id: manterId && initialMonster ? initialMonster.id : genId(),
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
