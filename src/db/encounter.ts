import { getDb } from "./client";
import { encounterToRow, rowToEncounter, type EncounterRow } from "./mappers";
import type { Encounter } from "../domain/types";

export async function saveEncounter(e: Encounter): Promise<void> {
  const db = await getDb();
  const r = encounterToRow(e);
  await db.execute("BEGIN");
  try {
    await db.execute("UPDATE encounters SET ativo = 0 WHERE id != $1", [r.id]);
    await db.execute(
      `INSERT INTO encounters (id, nome, rodada, turno_atual_idx, ativo, data)
       VALUES ($1,$2,$3,$4,1,$5)
       ON CONFLICT(id) DO UPDATE SET
         nome=$2, rodada=$3, turno_atual_idx=$4, ativo=1, data=$5`,
      [r.id, r.nome, r.rodada, r.turno_atual_idx, r.data],
    );
    await db.execute("COMMIT");
  } catch (err) {
    await db.execute("ROLLBACK");
    throw err;
  }
}

export async function loadActiveEncounter(): Promise<Encounter | null> {
  const db = await getDb();
  const rows = await db.select<EncounterRow[]>(
    "SELECT * FROM encounters WHERE ativo = 1 LIMIT 1",
  );
  return rows.length ? rowToEncounter(rows[0]) : null;
}

export async function clearActiveEncounter(): Promise<void> {
  const db = await getDb();
  await db.execute("UPDATE encounters SET ativo = 0 WHERE ativo = 1");
}
