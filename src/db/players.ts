import { getDb } from "./client";
import { playerToRow, rowToPlayer, type PlayerRow } from "./mappers";
import type { Player } from "../domain/types";

export async function listPlayers(): Promise<Player[]> {
  const db = await getDb();
  const rows = await db.select<PlayerRow[]>("SELECT * FROM players ORDER BY nome");
  return rows.map(rowToPlayer);
}

export async function upsertPlayer(p: Player): Promise<void> {
  const db = await getDb();
  const r = playerToRow(p);
  await db.execute(
    `INSERT INTO players (id, nome, init_bonus, ficha)
     VALUES ($1,$2,$3,$4)
     ON CONFLICT(id) DO UPDATE SET nome=$2, init_bonus=$3, ficha=$4`,
    [r.id, r.nome, r.init_bonus, r.ficha],
  );
}

export async function deletePlayer(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM players WHERE id = $1", [id]);
}
