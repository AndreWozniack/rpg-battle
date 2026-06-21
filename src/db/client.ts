import Database from "@tauri-apps/plugin-sql";
import { AMEACAS_PADRAO } from "./seed";
import { monsterToRow } from "./mappers";

let dbPromise: Promise<Database> | null = null;

const SCHEMA = `
CREATE TABLE IF NOT EXISTS monsters (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  pv_max INTEGER NOT NULL,
  defesa INTEGER NOT NULL,
  init_bonus INTEGER NOT NULL DEFAULT 0,
  pm_max INTEGER,
  ataques TEXT NOT NULL DEFAULT '[]',
  notas TEXT,
  ficha TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  init_bonus INTEGER NOT NULL DEFAULT 0,
  ficha TEXT NOT NULL DEFAULT '{}'
);
CREATE TABLE IF NOT EXISTS encounters (
  id TEXT PRIMARY KEY,
  sessao_id TEXT NOT NULL DEFAULT '',
  nome TEXT,
  status TEXT NOT NULL DEFAULT 'ativo',
  rodada INTEGER NOT NULL DEFAULT 1,
  turno_atual_idx INTEGER NOT NULL DEFAULT 0,
  data TEXT NOT NULL DEFAULT '[]'
);
CREATE TABLE IF NOT EXISTS sessoes (
  id TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  data TEXT NOT NULL
);
`;

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await Database.load("sqlite:rpgbattle.db");
      await db.execute(SCHEMA);
      try {
        await db.execute("ALTER TABLE monsters ADD COLUMN ficha TEXT NOT NULL DEFAULT '{}'");
      } catch (e) {
        // A coluna já existe ou a tabela acabou de ser criada com ela, ignorar erro.
      }
      try {
        await db.execute("ALTER TABLE encounters ADD COLUMN sessao_id TEXT NOT NULL DEFAULT ''");
      } catch (e) {
        // Coluna já existe.
      }
      try {
        await db.execute("ALTER TABLE encounters ADD COLUMN status TEXT NOT NULL DEFAULT 'ativo'");
      } catch (e) {
        // Coluna já existe.
      }
      await db.execute("DELETE FROM monsters WHERE id LIKE 'seed-%'");
      for (const m of AMEACAS_PADRAO) {
        const r = monsterToRow(m);
        await db.execute(
          `INSERT INTO monsters (id, nome, pv_max, defesa, init_bonus, pm_max, ataques, notas, ficha)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
           ON CONFLICT(id) DO NOTHING`,
          [r.id, r.nome, r.pv_max, r.defesa, r.init_bonus, r.pm_max, r.ataques, r.notas, r.ficha],
        );
      }
      return db;
    })();
  }
  return dbPromise;
}
