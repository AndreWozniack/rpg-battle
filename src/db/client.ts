import Database from "@tauri-apps/plugin-sql";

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
  nome TEXT,
  rodada INTEGER NOT NULL DEFAULT 1,
  turno_atual_idx INTEGER NOT NULL DEFAULT 0,
  ativo INTEGER NOT NULL DEFAULT 1,
  data TEXT NOT NULL DEFAULT '[]'
);
`;

export async function getDb(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await Database.load("sqlite:rpgbattle.db");
      await db.execute(SCHEMA);
      return db;
    })();
  }
  return dbPromise;
}
