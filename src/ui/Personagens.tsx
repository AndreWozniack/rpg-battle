import { useState } from "react";
import type { Player, Attack, Habilidade } from "../domain/types";
import { upsertPlayer, deletePlayer } from "../db/players";
import { useApp } from "../store/app";
import { Modal, Button, Field, Input, NumberInput, Textarea, StatLabel } from "./components";

const genId = () => crypto.randomUUID();

type FormState = { mode: "novo" } | { mode: "editar"; player: Player } | null;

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

export function Personagens() {
  const { players, carregarTudo } = useApp();
  const [form, setForm] = useState<FormState>(null);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-4">
        <h2 className="text-[22px] text-ouro tracking-wide">Personagens</h2>
        <Button variant="rubi" onClick={() => setForm({ mode: "novo" })}>
          + Novo personagem
        </Button>
      </div>

      <div className="max-w-[600px]">
        <ul className="list-none m-0 p-0 flex flex-col gap-2">
          {players.length === 0 && (
            <li className="p-6 italic text-texto-suave opacity-70 bg-superficie border border-borda rounded-card text-center">
              Nenhum PJ cadastrado.
            </li>
          )}
          {players.map((p) => (
            <li
              key={p.id}
              className="flex justify-between items-center py-2 px-3 bg-superficie border border-borda rounded-lg flex-wrap gap-2"
            >
              <span className="font-semibold">{p.nome}</span>
              <div className="flex gap-2 flex-wrap justify-end items-center">
                <StatLabel>Des +{p.init_bonus}</StatLabel>
                {p.pv_max !== undefined && <StatLabel>PV {p.pv_max}</StatLabel>}
                {p.pm_max !== undefined && <StatLabel>PM {p.pm_max}</StatLabel>}
                {p.defesa !== undefined && <StatLabel>Defesa {p.defesa}</StatLabel>}
                <Button aria-label={`editar ${p.nome}`} onClick={() => setForm({ mode: "editar", player: p })}>
                  Editar
                </Button>
                <Button
                  aria-label={`excluir ${p.nome}`}
                  onClick={async () => {
                    if (!window.confirm(`Excluir o PJ "${p.nome}"?`)) return;
                    await deletePlayer(p.id);
                    await carregarTudo();
                  }}
                >
                  Excluir
                </Button>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {form && (
        <Modal titulo={form.mode === "editar" ? `Editar ${form.player.nome}` : "Novo personagem"} onFechar={() => setForm(null)}>
          <PjForm
            initialPlayer={form.mode === "editar" ? form.player : undefined}
            onSalvar={async (p) => {
              await upsertPlayer(p);
              await carregarTudo();
              setForm(null);
            }}
          />
        </Modal>
      )}
    </div>
  );
}

function PjForm({ initialPlayer, onSalvar }: { initialPlayer?: Player; onSalvar: (p: Player) => void }) {
  const serializeAtaques = (attacks?: Attack[]) =>
    attacks ? attacks.map((a) => `${a.nome}: ${a.texto}`).join("\n") : "";
  const serializeHabilidades = (habs?: Habilidade[]) =>
    habs ? habs.map((h) => `${h.nome}: ${h.texto}`).join("\n") : "";

  const [f, setF] = useState({
    nome: initialPlayer?.nome ?? "",
    des: initialPlayer?.init_bonus ?? 0,
    pv: initialPlayer?.pv_max ?? ("" as number | ""),
    pm: initialPlayer?.pm_max ?? ("" as number | ""),
    defesa: initialPlayer?.defesa ?? ("" as number | ""),
    fort: initialPlayer?.fort ?? ("" as number | ""),
    ref: initialPlayer?.ref ?? ("" as number | ""),
    von: initialPlayer?.von ?? ("" as number | ""),
    imunidades: initialPlayer?.imunidades ?? "",
    resistencias: initialPlayer?.resistencias ?? "",
    pericias: initialPlayer?.pericias ?? "",
    ataques: serializeAtaques(initialPlayer?.ataques),
    habilidades: serializeHabilidades(initialPlayer?.habilidades),
  });

  const up = (k: string, v: unknown) => setF({ ...f, [k]: v });

  return (
    <div className="flex flex-col gap-3">
      <Field label="Nome">
        <Input aria-label="nome do PJ" value={f.nome} onChange={(e) => up("nome", e.target.value)} />
      </Field>
      <Field label="Des (iniciativa)">
        <NumberInput aria-label="des do PJ" value={f.des} onChange={(e) => up("des", Number(e.target.value) || 0)} />
      </Field>
      <Field label="PV">
        <NumberInput
          aria-label="pv do PJ"
          value={f.pv}
          onChange={(e) => up("pv", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="PM">
        <NumberInput
          aria-label="pm do PJ"
          value={f.pm}
          onChange={(e) => up("pm", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="Defesa">
        <NumberInput
          aria-label="defesa do PJ"
          value={f.defesa}
          onChange={(e) => up("defesa", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="Fort">
        <NumberInput
          aria-label="fort do PJ"
          value={f.fort}
          onChange={(e) => up("fort", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="Ref">
        <NumberInput
          aria-label="ref do PJ"
          value={f.ref}
          onChange={(e) => up("ref", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="Von">
        <NumberInput
          aria-label="von do PJ"
          value={f.von}
          onChange={(e) => up("von", e.target.value === "" ? "" : Number(e.target.value))}
        />
      </Field>
      <Field label="Perícias (referência rápida)">
        <Input aria-label="pericias do PJ" value={f.pericias} onChange={(e) => up("pericias", e.target.value)} />
      </Field>
      <Field label="Imunidades">
        <Input aria-label="imunidades pj" value={f.imunidades} onChange={(e) => up("imunidades", e.target.value)} />
      </Field>
      <Field label="Resistências">
        <Input aria-label="resistencias do PJ" value={f.resistencias} onChange={(e) => up("resistencias", e.target.value)} />
      </Field>
      <Field label="Ataques (um por linha: rótulo / descrição)">
        <Textarea aria-label="ataques do PJ" value={f.ataques} onChange={(e) => up("ataques", e.target.value)} />
      </Field>
      <Field label="Habilidades (uma por linha: rótulo / descrição)">
        <Textarea aria-label="habilidades pj" value={f.habilidades} onChange={(e) => up("habilidades", e.target.value)} />
      </Field>
      <Button
        variant="rubi"
        onClick={() => {
          if (!f.nome.trim()) return;
          const p: Player = {
            id: initialPlayer?.id ?? genId(),
            nome: f.nome.trim(),
            init_bonus: f.des,
            ...(f.pv !== "" ? { pv_max: f.pv } : {}),
            ...(f.pm !== "" ? { pm_max: f.pm } : {}),
            ...(f.defesa !== "" ? { defesa: f.defesa } : {}),
            ...(f.fort !== "" ? { fort: f.fort } : {}),
            ...(f.ref !== "" ? { ref: f.ref } : {}),
            ...(f.von !== "" ? { von: f.von } : {}),
            ...(f.pericias.trim() ? { pericias: f.pericias.trim() } : {}),
            ...(f.imunidades.trim() ? { imunidades: f.imunidades.trim() } : {}),
            ...(f.resistencias.trim() ? { resistencias: f.resistencias.trim() } : {}),
            ataques: parseLinhas(f.ataques),
            habilidades: parseLinhas(f.habilidades),
          };
          onSalvar(p);
        }}
      >
        Salvar PJ
      </Button>
    </div>
  );
}
