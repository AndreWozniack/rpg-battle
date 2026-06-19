import { useEffect, useState } from "react";
import type { Combatant, Monster } from "../domain/types";
import { spawn } from "../domain/combat";
import { listMonsters } from "../db/bestiary";
import { useCombat } from "../store/combat";

const genId = () => crypto.randomUUID();

export function EncounterBuilder() {
  const [monstros, setMonstros] = useState<Monster[]>([]);
  const [draft, setDraft] = useState<Combatant[]>([]);
  const [pjNome, setPjNome] = useState("");
  const [pjIni, setPjIni] = useState(0);
  const [pjPv, setPjPv] = useState<number | "">("");
  const startEncounter = useCombat((s) => s.startEncounter);

  useEffect(() => {
    listMonsters().then(setMonstros).catch(() => setMonstros([]));
  }, []);

  function addFromBestiary(m: Monster, qtd: number) {
    setDraft((d) => [...d, ...spawn(m, qtd, genId)]);
  }

  function addPj() {
    if (!pjNome.trim()) return;
    const pj: Combatant = {
      id: genId(), nome_display: pjNome.trim(), origem: { tipo: "pj" },
      iniciativa: pjIni, condicoes: [],
      ...(pjPv !== "" ? { pv_atual: pjPv, pv_max: pjPv } : {}),
    };
    setDraft((d) => [...d, pj]);
    setPjNome(""); setPjIni(0); setPjPv("");
  }

  function setIni(id: string, value: number) {
    setDraft((d) => d.map((c) => (c.id === id ? { ...c, iniciativa: value } : c)));
  }

  return (
    <div className="builder">
      <h3>Bestiário</h3>
      <ul>
        {monstros.map((m) => (
          <li key={m.id}>
            {m.nome} (PV {m.pv_max}, Def {m.defesa})
            <button onClick={() => addFromBestiary(m, 1)}>+1</button>
            <button onClick={() => addFromBestiary(m, 3)}>+3</button>
          </li>
        ))}
      </ul>

      <h3>PJ leve</h3>
      <input aria-label="nome do PJ" placeholder="Nome" value={pjNome}
        onChange={(e) => setPjNome(e.target.value)} />
      <input aria-label="iniciativa do PJ" type="number" placeholder="Init" value={pjIni}
        onChange={(e) => setPjIni(Number(e.target.value) || 0)} />
      <input aria-label="pv do PJ" type="number" placeholder="PV (opcional)"
        value={pjPv} onChange={(e) => setPjPv(e.target.value === "" ? "" : Number(e.target.value))} />
      <button onClick={addPj}>Adicionar PJ</button>

      <h3>Combate ({draft.length})</h3>
      <ul>
        {draft.map((c) => (
          <li key={c.id}>
            {c.nome_display}
            <input aria-label={`init ${c.nome_display} ${c.id}`} type="number" value={c.iniciativa}
              onChange={(e) => setIni(c.id, Number(e.target.value) || 0)} />
          </li>
        ))}
      </ul>

      <button disabled={draft.length === 0}
        onClick={() => { startEncounter(draft); setDraft([]); }}>
        Iniciar combate
      </button>
    </div>
  );
}
