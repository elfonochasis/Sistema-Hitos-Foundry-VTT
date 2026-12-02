import { GAMES, POWER_CATEGORIES } from "./games.mjs";

export const HITOS = {
  games: GAMES,
  powerCategories: POWER_CATEGORIES,
  weaponKind: {
    cuerpo: "Hitos.Arma.Cuerpo",
    distancia: "Hitos.Arma.Distancia",
    sobrenatural: "Hitos.Arma.Sobrenatural"
  },
  damageTypes: {
    "": "—",
    A: "Hitos.TipoDanio.A",
    L: "Hitos.TipoDanio.L",
    P: "Hitos.TipoDanio.P"
  },
  naturalezas: {
    disciplina: "Hitos.Naturaleza.disciplina",
    impetu: "Hitos.Naturaleza.impetu",
    cautela: "Hitos.Naturaleza.cautela"
  },
  skillCategories: {
    ffisica: "Hitos.FFisica",
    combate: "Hitos.Combate",
    percepcion: "Hitos.Percepcion",
    subterfugio: "Hitos.Subterfugio",
    interaccion: "Hitos.Interaccion",
    cultura: "Hitos.Cultura",
    profesion: "Hitos.Profesion",
    ocultismo: "Hitos.Ocultismo",
    arcanas: "Hitos.Arcanas",
    otra: "Hitos.Otra"
  },
  /** Fuentes incluidas con el sistema (licencias OFL / Apache). */
  fonts: {
    "Oswald": { file: "oswald", weights: [400, 700] },
    "IM Fell English": { file: "im-fell-english", weights: [400] },
    "Special Elite": { file: "special-elite", weights: [400] },
    "Black Ops One": { file: "black-ops-one", weights: [400] },
    "Orbitron": { file: "orbitron", weights: [400, 700] },
    "Cinzel": { file: "cinzel", weights: [400, 700] },
    "Almendra": { file: "almendra", weights: [400, 700] },
    "Playfair Display": { file: "playfair-display", weights: [400, 700] }
  }
};
