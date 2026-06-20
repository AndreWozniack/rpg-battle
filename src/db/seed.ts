import type { Monster } from "../domain/types";

export const AMEACAS_PADRAO: Monster[] = [
  {
    id: "seed-goblin", nome: "Goblin", pv_max: 9, defesa: 14, init_bonus: 3,
    ataques: [{ nome: "Adaga", texto: "+4, 1d4+1" }],
    nd: "1/2", tipo: "Humanoide (goblinoide)", tamanho: "Pequeno",
    deslocamento: "9m", fort: 1, ref: 5, von: 0,
    habilidades: [{ nome: "Faro", texto: "Percebe criaturas por olfato a 10m." }],
    origem_padrao: true,
  },
  {
    id: "seed-lobo", nome: "Lobo", pv_max: 13, defesa: 14, init_bonus: 3,
    ataques: [{ nome: "Mordida", texto: "+5, 1d6+2 e derrubar" }],
    nd: "1", tipo: "Animal", tamanho: "Médio",
    deslocamento: "15m", fort: 4, ref: 5, von: 1,
    habilidades: [{ nome: "Matilha", texto: "+1 em ataque por aliado adjacente ao alvo." }],
    origem_padrao: true,
  },
  {
    id: "seed-esqueleto", nome: "Esqueleto", pv_max: 11, defesa: 13, init_bonus: 2,
    ataques: [{ nome: "Espada longa", texto: "+3, 1d8+1" }],
    nd: "1/2", tipo: "Morto-vivo", tamanho: "Médio",
    deslocamento: "9m", fort: 0, ref: 2, von: 2,
    imunidades: "frio, veneno, efeitos mentais",
    habilidades: [{ nome: "Imunidades de morto-vivo", texto: "Imune a sangramento e morte súbita." }],
    origem_padrao: true,
  },
];
