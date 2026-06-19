import { useEffect, useState } from "react";
import type { Monster } from "../domain/types";
import { listMonsters, upsertMonster, deleteMonster } from "../db/bestiary";

const genId = () => crypto.randomUUID();

const VAZIO = { nome: "", pv_max: 1, defesa: 10, init_bonus: 0, ataques: "" };

export function Bestiary() {
  const [monstros, setMonstros] = useState<Monster[]>([]);
  const [form, setForm] = useState({ ...VAZIO });

  async function refresh() {
    setMonstros(await listMonsters());
  }
  useEffect(() => { refresh().catch(() => {}); }, []);

  async function salvar() {
    if (!form.nome.trim()) return;
    const ataques = form.ataques
      .split("\n").map((l) => l.trim()).filter(Boolean)
      .map((l) => { const [nome, ...r] = l.split(":"); return { nome: nome.trim(), texto: r.join(":").trim() }; });
    const m: Monster = {
      id: genId(), nome: form.nome.trim(), pv_max: form.pv_max,
      defesa: form.defesa, init_bonus: form.init_bonus, ataques,
    };
    await upsertMonster(m);
    setForm({ ...VAZIO });
    await refresh();
  }

  return (
    <div className="bestiary">
      <h3>Novo monstro</h3>
      <label>Nome <input aria-label="nome" value={form.nome}
        onChange={(e) => setForm({ ...form, nome: e.target.value })} /></label>
      <label>PV <input aria-label="pv" type="number" value={form.pv_max}
        onChange={(e) => setForm({ ...form, pv_max: Number(e.target.value) || 0 })} /></label>
      <label>Defesa <input aria-label="defesa" type="number" value={form.defesa}
        onChange={(e) => setForm({ ...form, defesa: Number(e.target.value) || 0 })} /></label>
      <label>Init bônus <input aria-label="init bonus" type="number" value={form.init_bonus}
        onChange={(e) => setForm({ ...form, init_bonus: Number(e.target.value) || 0 })} /></label>
      <label>Ataques (um por linha: rótulo / descrição)
        <textarea aria-label="ataques" value={form.ataques}
          onChange={(e) => setForm({ ...form, ataques: e.target.value })} /></label>
      <button onClick={salvar}>Salvar monstro</button>

      <h3>Lista de monstros</h3>
      <ul>
        {monstros.map((m) => (
          <li key={m.id}>
            {m.nome} (PV {m.pv_max}, Def {m.defesa})
            <button onClick={async () => { await deleteMonster(m.id); await refresh(); }}>excluir</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
