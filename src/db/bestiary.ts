import { getDb } from "./client";
import { monsterToRow, rowToMonster, type MonsterRow } from "./mappers";
import type { Monster } from "../domain/types";

export async function listMonsters(): Promise<Monster[]> {
  const db = await getDb();
  const rows = await db.select<MonsterRow[]>("SELECT * FROM monsters ORDER BY nome");
  return rows.map(rowToMonster);
}

export async function upsertMonster(m: Monster): Promise<void> {
  const db = await getDb();
  const r = monsterToRow(m);
  await db.execute(
    `INSERT INTO monsters (id, nome, pv_max, defesa, init_bonus, pm_max, ataques, notas, ficha)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
     ON CONFLICT(id) DO UPDATE SET
       nome=$2, pv_max=$3, defesa=$4, init_bonus=$5, pm_max=$6, ataques=$7, notas=$8, ficha=$9`,
    [r.id, r.nome, r.pv_max, r.defesa, r.init_bonus, r.pm_max, r.ataques, r.notas, r.ficha],
  );
}

export async function deleteMonster(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM monsters WHERE id = $1", [id]);
}
