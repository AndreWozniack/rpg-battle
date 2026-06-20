import type { Monster } from "./types";

function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strips accents
    .replace(/-/g, " "); // simplifies hyphens to spaces
}

export function filtrarAmeacas(monstros: Monster[], termo: string): Monster[] {
  const queryOriginal = termo.trim();
  if (!queryOriginal) return monstros;

  const queryNormalized = normalizeString(queryOriginal);
  
  // Clean prefix "nd" with optional spaces/hyphens (e.g., "nd 3", "nd-3", "nd3")
  const ndQuery = queryNormalized.replace(/^nd[\s-]*/i, "");

  return monstros.filter((m) => {
    const nomeOk = normalizeString(m.nome).includes(queryNormalized);
    const tipoOk = m.tipo ? normalizeString(m.tipo).includes(queryNormalized) : false;
    const ndOk = m.nd ? m.nd.toLowerCase() === ndQuery : false;

    return nomeOk || tipoOk || ndOk;
  });
}
