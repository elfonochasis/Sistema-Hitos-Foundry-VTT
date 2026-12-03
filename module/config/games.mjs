/**
 * Definición de los juegos que usan el sistema Hitos.
 *
 * Cada juego indica qué habilidades se muestran en la hoja, qué contadores
 * propios tiene, cómo se calculan algunas puntuaciones derivadas y qué tema
 * visual usa. El juego activo se elige en los ajustes del mundo.
 */

/** Las siete habilidades básicas comunes a casi todos los juegos. */
const BASIC_SKILLS = ["ffisica", "combate", "percepcion", "subterfugio", "interaccion", "cultura", "profesion"];

/** Todas las claves de habilidad conocidas (se guardan siempre, se muestran según el juego). */
export const ALL_SKILLS = [
  ...BASIC_SKILLS,
  "ocultismo", "psiquico", "brujeria", "arcanas", "tempodinamica",
  "adicional1", "adicional2", "adicional3", "adicional4"
];

/** Etiquetas por defecto de cada habilidad. */
export const SKILL_LABELS = {
  ffisica: "Hitos.FFisica",
  combate: "Hitos.Combate",
  percepcion: "Hitos.Percepcion",
  subterfugio: "Hitos.Subterfugio",
  interaccion: "Hitos.Interaccion",
  cultura: "Hitos.Cultura",
  profesion: "Hitos.Profesion",
  ocultismo: "Hitos.Ocultismo",
  psiquico: "Hitos.Psiquico",
  brujeria: "Hitos.Brujeria",
  arcanas: "Hitos.Arcanas",
  tempodinamica: "Hitos.Tempodinamica",
  adicional1: "", adicional2: "", adicional3: "", adicional4: ""
};

/** Valores por defecto compartidos por todos los juegos. */
const DEFAULTS = {
  engine: "classic",          // "classic" (Hitos estándar) o "taura" (naturalezas y contadores)
  skills: [...BASIC_SKILLS],
  skillLabels: {},
  extraSkillSlots: true,      // muestra adicional1-4 y la lista libre de habilidades
  mentalHealth: false,        // Entereza y Estabilidad mental
  degeneracion: false,
  hitos: 4,
  defenseUnaware: -2,         // modificador a la Defensa desprevenido
  drama: 5,
  counters: [],               // contadores propios del juego
  powers: null,               // etiqueta de la pestaña de poderes (null = sin pestaña)
  powerCategories: [],
  implants: false,
  races: false,
  tokenBar: "resistencia",
  theme: "core",
  fonts: { head: "Oswald", body: "Signika" }
};

export const GAMES = {
  core: {
    ...DEFAULTS,
    label: "Hitos.Game.core",
    short: "Hitos",
    publisher: "Guía Genérica",
    mentalHealthOptional: true,
    powers: "Hitos.Tab.Poderes",
    powerCategories: ["magia", "brujeria", "psionica", "superpoder"],
    implants: true,
    races: true,
    theme: "core",
    fonts: { head: "Oswald", body: "Signika" }
  },
  cultos: {
    ...DEFAULTS,
    label: "Hitos.Game.cultos",
    short: "Cultos Innombrables",
    publisher: "Horror lovecraftiano",
    skills: [...BASIC_SKILLS, "ocultismo", "arcanas"],
    legacySkills: ["psiquico", "brujeria"],
    mentalHealth: true,
    degeneracion: true,
    defenseUnaware: -3,
    powers: "Hitos.Tab.Magia",
    powerCategories: ["arcana", "superior", "objeto", "tomo"],
    theme: "cultos",
    fonts: { head: "IM Fell English", body: "Signika" }
  },
  lcdt: {
    ...DEFAULTS,
    label: "Hitos.Game.lcdt",
    short: "Las Corrientes del Tiempo",
    publisher: "Viajes en el tiempo",
    skills: [...BASIC_SKILLS, "tempodinamica"],
    powers: "Hitos.Tab.Poderes",
    powerCategories: ["tempodinamica"],
    theme: "lcdt",
    fonts: { head: "Playfair Display", body: "Signika" }
  },
  "2084": {
    ...DEFAULTS,
    label: "Hitos.Game.2084",
    short: "2084",
    publisher: "Distopía burocrática",
    counters: ["ciudadania"],
    theme: "c2084",
    fonts: { head: "Special Elite", body: "Signika" }
  },
  mundoroto: {
    ...DEFAULTS,
    label: "Hitos.Game.mundoroto",
    short: "Postapocalíptica: Mundo roto",
    publisher: "Supervivencia postapocalíptica",
    skillLabels: { cultura: "Hitos.Conocimiento", profesion: "Hitos.Gremio" },
    mentalHealth: true,
    counters: ["murmullo"],
    powers: "Hitos.Tab.Despertados",
    powerCategories: ["tecnochamanismo", "sanacion", "sacerdocio", "despertado"],
    implants: true,
    theme: "mundoroto",
    fonts: { head: "Black Ops One", body: "Signika" }
  },
  traumaunit: {
    ...DEFAULTS,
    label: "Hitos.Game.traumaunit",
    short: "Trauma Unit",
    publisher: "Ciberpunk médico · Detroit 2066",
    counters: ["humanidad"],
    implants: true,
    theme: "traumaunit",
    fonts: { head: "Orbitron", body: "Signika" }
  },
  unrealms: {
    ...DEFAULTS,
    label: "Hitos.Game.unrealms",
    short: "Unrealms",
    publisher: "Fantasía urbana",
    skills: [...BASIC_SKILLS, "arcanas"],
    counters: ["cobertura"],
    powers: "Hitos.Tab.Magia",
    powerCategories: ["glifo", "arcana"],
    races: true,
    theme: "unrealms",
    fonts: { head: "Cinzel", body: "Signika" }
  },
  taura: {
    ...DEFAULTS,
    engine: "taura",
    label: "Hitos.Game.taura",
    short: "Taura",
    publisher: "Fantasía steampunk",
    skills: [],
    extraSkillSlots: false,
    hitos: 5,
    drama: 4,
    counters: ["salud", "fatiga", "posicion", "cordura"],
    powers: "Hitos.Tab.Poderes",
    powerCategories: ["psionica", "artemistica", "alquimia", "estilo", "treta"],
    races: true,
    tokenBar: "taura.salud",
    theme: "taura",
    fonts: { head: "Almendra", body: "Signika" }
  }
};

/** Etiquetas de las categorías de poder. */
export const POWER_CATEGORIES = {
  magia: "Hitos.Poder.magia",
  brujeria: "Hitos.Poder.brujeria",
  psionica: "Hitos.Poder.psionica",
  superpoder: "Hitos.Poder.superpoder",
  arcana: "Hitos.Poder.arcana",
  superior: "Hitos.Poder.superior",
  objeto: "Hitos.Poder.objeto",
  tomo: "Hitos.Poder.tomo",
  tempodinamica: "Hitos.Poder.tempodinamica",
  tecnochamanismo: "Hitos.Poder.tecnochamanismo",
  sanacion: "Hitos.Poder.sanacion",
  sacerdocio: "Hitos.Poder.sacerdocio",
  despertado: "Hitos.Poder.despertado",
  glifo: "Hitos.Poder.glifo",
  artemistica: "Hitos.Poder.artemistica",
  alquimia: "Hitos.Poder.alquimia",
  estilo: "Hitos.Poder.estilo",
  treta: "Hitos.Poder.treta",
  otro: "Hitos.Poder.otro"
};

/** Devuelve la configuración del juego activo. */
export function currentGameId() {
  let id = "cultos";
  try { id = game.settings.get("hitos", "gameModule"); } catch (e) { /* ajustes aún no registrados */ }
  return GAMES[id] ? id : "core";
}

export function currentGame() {
  return GAMES[currentGameId()];
}

/** ¿Está activa la salud mental (Entereza / Estabilidad mental)? */
export function mentalHealthEnabled() {
  try { return game.settings.get("hitos", "mentalHealthEnabled"); } catch (e) { return currentGame().mentalHealth; }
}

/** Etiqueta de una habilidad según el juego activo. */
export function skillLabel(key, game = currentGame()) {
  return game.skillLabels?.[key] ?? SKILL_LABELS[key] ?? key;
}

/** ¿Se debe mostrar la habilidad `key` en la hoja? */
export function skillVisible(key, data, game = currentGame()) {
  if (game.engine === "taura") return false;
  if (key.startsWith("adicional")) return game.extraSkillSlots;
  if (game.skills.includes(key)) return true;
  // Si el personaje ya tiene puntos o un nombre en una habilidad de otro juego, no se oculta.
  return Number(data?.value) > 0 || !!data?.concept;
}
