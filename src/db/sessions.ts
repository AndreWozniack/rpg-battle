import { getDb } from "./client";
import { sessaoToRow, rowToSessao, type SessaoRow } from "./mappers";
import type { Sessao } from "../domain/types";

export async function listSessoes(): Promise<Sessao[]> {
  const db = await getDb();
  const rows = await db.select<SessaoRow[]>("SELECT * FROM sessoes ORDER BY data DESC, nome");
  return rows.map(rowToSessao);
}

export async function upsertSessao(s: Sessao): Promise<void> {
  const db = await getDb();
  const r = sessaoToRow(s);
  await db.execute(
    `INSERT INTO sessoes (id, nome, data) VALUES ($1,$2,$3)
     ON CONFLICT(id) DO UPDATE SET nome=$2, data=$3`,
    [r.id, r.nome, r.data],
  );
}

export async function deleteSessao(id: string): Promise<void> {
  const db = await getDb();
  await db.execute("DELETE FROM encounters WHERE sessao_id = $1", [id]);
  await db.execute("DELETE FROM sessoes WHERE id = $1", [id]);
}
