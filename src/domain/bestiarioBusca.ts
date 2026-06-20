import type { Monster } from "./types";

export function filtrarAmeacas(monstros: Monster[], termo: string): Monster[] {
  if (!termo.trim()) return monstros;
  const t = termo.toLowerCase().trim();
  return monstros.filter((m) => {
    const nomeOk = m.nome.toLowerCase().includes(t);
    const tipoOk = m.tipo ? m.tipo.toLowerCase().includes(t) : false;
    const ndOk = m.nd ? m.nd.toLowerCase() === t : false;
    return nomeOk || tipoOk || ndOk;
  });
}
