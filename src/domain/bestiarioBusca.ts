import type { Monster } from "./types";

function normalizeString(str: string): string {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strips accents
    .replace(/-/g, " "); // simplifies hyphens to spaces
}

export function filtrarAmeacas(monstros: Monster[], termo: string): Monster[] {
  if (!termo.trim()) return monstros;
  
  const queryOriginal = termo.toLowerCase().trim();
  const queryNormalized = normalizeString(termo);
  
  // Clean prefix "nd " for the ND check
  const ndQuery = queryOriginal.startsWith("nd ") 
    ? queryOriginal.substring(3).trim() 
    : queryOriginal;

  return monstros.filter((m) => {
    const nomeNormalized = normalizeString(m.nome);
    const nomeOk = nomeNormalized.includes(queryNormalized);

    const tipoNormalized = m.tipo ? normalizeString(m.tipo) : "";
    const tipoOk = m.tipo ? tipoNormalized.includes(queryNormalized) : false;

    const ndOk = m.nd ? m.nd.toLowerCase() === ndQuery : false;

    return nomeOk || tipoOk || ndOk;
  });
}
