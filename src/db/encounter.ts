import { getDb } from "./client";
import { encounterToRow, rowToEncounter, type EncounterRow } from "./mappers";
import type { Encounter } from "../domain/types";

export async function saveEncounter(e: Encounter): Promise<void> {
  const db = await getDb();
  const r = encounterToRow(e);
  await db.execute(
    `INSERT INTO encounters (id, sessao_id, nome, status, rodada, turno_atual_idx, data)
     VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT(id) DO UPDATE SET
       sessao_id=$2, nome=$3, status=$4, rodada=$5, turno_atual_idx=$6, data=$7`,
    [r.id, r.sessao_id, r.nome, r.status, r.rodada, r.turno_atual_idx, r.data],
  );
}

export async function listEncontrosBySessao(sessaoId: string): Promise<Encounter[]> {
  const db = await getDb();
  const rows = await db.select<EncounterRow[]>(
    "SELECT * FROM encounters WHERE sessao_id = $1 ORDER BY rowid",
    [sessaoId],
  );
  return rows.map(rowToEncounter);
}

export async function loadEncontroAtivo(): Promise<Encounter | null> {
  const db = await getDb();
  const rows = await db.select<EncounterRow[]>(
    "SELECT * FROM encounters WHERE status = 'ativo' LIMIT 1",
  );
  return rows.length ? rowToEncounter(rows[0]) : null;
}

export async function deleteEncontro(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM encounters WHERE id = $1", [id]);
}
