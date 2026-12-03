import { num, str, bool, html, schema, array, toInt, cleanNumbers } from "./fields.mjs";
import { ALL_SKILLS, SKILL_LABELS, currentGame, mentalHealthEnabled } from "../config/games.mjs";

/* -------------------------------------------- */
/*  Piezas comunes                              */
/* -------------------------------------------- */

const attribute = (label) => schema({
  label: str(label),
  concept: str(),
  value: num(0),
  min: num(0),
  max: num(12),
  spent: bool()
});

const skill = (key) => schema({
  label: str(SKILL_LABELS[key] ?? ""),
  concept: str(),
  value: num(0),
  min: num(0),
  max: num(12),
  spent: bool(),
  available: bool(true),
  gameModule: str("core")
});

const hito = () => schema({ value: str(), spent: bool() });
const counter = (value, max) => schema({ value: num(value), max: num(max) });

function bioSchema() {
  return {
    concepto: str(),
    biografia: html(),
    descripcion: html(),
    extras: html(),
    notas: html(),
    cita: str(),
    drama: schema({ value: num(5), min: num(0), max: num(5) })
  };
}

function hitosSchema(count = 5) {
  const out = {};
  for (let i = 1; i <= count; i++) out[`hito${i}`] = hito();
  return out;
}

function extraFieldsSchema() {
  return {
    campoadicional1: schema({ label: str(), value: num(0) }),
    campoadicional2: schema({ label: str(), value: num(0) })
  };
}

/** Rutas numéricas que en mundos antiguos podían guardarse como "" o texto. */
const LEGACY_NUMBERS = [
  "aguante.value", "entereza.value", "resistencia.value", "resistencia.max", "resistencia.consolidated", "resistencia.mod",
  "estabilidadMental.value", "estabilidadMental.max", "estabilidadMental.consolidated", "estabilidadMental.mod",
  "estabilidadMental.degeneracion.value", "iniciativa", "rd", "defensa.normal", "defensa.des",
  "danio.cuerpo", "danio.distancia", "drama.value", "drama.max",
  "campoadicional1.value", "campoadicional2.value",
  ...["for", "ref", "vol", "int"].map(k => `atributos.${k}.value`),
  ...ALL_SKILLS.map(k => `habilidades.${k}.value`)
];

/* -------------------------------------------- */
/*  Personajes y PNJ                            */
/* -------------------------------------------- */

export class HitosCharacterData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    const habilidades = {};
    for (const key of ALL_SKILLS) habilidades[key] = skill(key);
    return {
      ...bioSchema(),
      ...hitosSchema(5),
      ...extraFieldsSchema(),
      complicacion: hito(),
      // Aspectos temporales (efectos de tretas, rituales, pociones…)
      estados: array(schema({ nombre: str(), spent: bool() })),
      // Bonificaciones que pueden modificar los efectos activos
      bonos: schema({
        ataque: num(0), defensa: num(0), iniciativa: num(0), aguante: num(0), entereza: num(0),
        rd: num(0), danioCuerpo: num(0), danioDistancia: num(0), resistencia: num(0)
      }),
      raza: str(),
      linaje: str(),
      dinero: num(0),
      atributos: schema({
        for: attribute("Hitos.FOR"),
        ref: attribute("Hitos.REF"),
        vol: attribute("Hitos.VOL"),
        int: attribute("Hitos.INT")
      }),
      habilidades: schema(habilidades),
      habilidadesExtra: array(schema({
        nombre: str(),
        categoria: str("profesion"),
        tipo: str(""),            // "" | magia | brujeria | psiquica (marca de la Guía Genérica)
        valor: num(0),
        spent: bool()
      })),
      // Salud física
      aguante: schema({ label: str("Hitos.Aguante"), value: num(0) }),
      resistencia: schema({
        label: str("Hitos.HP"), value: num(0), max: num(15), min: num(0),
        consolidated: num(0), status: str(), mod: num(0)
      }),
      secuelas: schema({ value: str() }),
      // Salud mental
      entereza: schema({ label: str("Hitos.Entereza"), value: num(0) }),
      estabilidadMental: schema({
        label: str("Hitos.MP"), value: num(0), max: num(15), min: num(0),
        consolidated: num(0), status: str(), mod: num(0),
        degeneracion: schema({ value: num(0), description: str() })
      }),
      transtornos: schema({ value: str() }),
      // Combate
      iniciativa: num(0),
      rd: num(0),
      defensa: schema({ normal: num(0), des: num(0) }),
      danio: schema({ cuerpo: num(0), distancia: num(0), sobrenatural: num(0) }),
      // Taura
      naturalezas: schema({ disciplina: num(0), impetu: num(0), cautela: num(0) }),
      talentos: array(str()),
      taura: schema({
        salud: counter(4, 4),
        fatiga: counter(5, 5),
        posicion: counter(1, 1),
        cordura: counter(5, 5),
        toxicidad: schema({ value: num(0) })
      }),
      // Contadores propios de otros juegos
      ciudadania: schema({ value: num(0) }),
      murmullo: schema({ value: num(0) }),
      humanidad: schema({ value: num(0), transhumanismo: num(0), ajuste: num(0) }),
      cobertura: schema({ value: num(0), max: num(0) })
    };
  }

  /** Limpia datos de versiones anteriores (template.json) antes de validarlos. */
  static migrateData(source) {
    cleanNumbers(source, LEGACY_NUMBERS);
    // Algunas versiones guardaban los hitos y conceptos como HTML de un div editable.
    const strip = v => (typeof v === "string" && v.includes("<")) ? v.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").trim() : v;
    for (const key of ["hito1", "hito2", "hito3", "hito4", "hito5", "complicacion", "secuelas", "transtornos"]) {
      if (source[key]?.value !== undefined) source[key].value = strip(source[key].value);
    }
    for (const key of ["concepto", "cita"]) if (key in source) source[key] = strip(source[key]);
    for (const group of ["atributos", "habilidades"]) {
      for (const entry of Object.values(source[group] ?? {})) {
        if (entry && typeof entry === "object") {
          if ("concept" in entry) entry.concept = strip(entry.concept);
          if ("label" in entry) entry.label = strip(entry.label);
        }
      }
    }
    return super.migrateData(source);
  }

  /** ¿Usa este actor los valores derivados escritos a mano? (solo PNJ) */
  get isManual() {
    return false;
  }

  prepareDerivedData() {
    const game = currentGame();
    if (game.engine === "taura") this._prepareTaura(game);
    else this._prepareClassic(game);
  }

  /* -------------------------------------------- */

  /** Mejor armadura equipada (las armaduras no se suman) y bonificaciones de escudo. */
  _armor() {
    let rd = 0;
    let shield = 0;
    for (const item of this.parent?.items ?? []) {
      const s = item.system;
      if (item.type === "armor" && s.equipped) {
        rd = Math.max(rd, toInt(s.rd));
        shield += toInt(s.defensa);
      } else if (item.type === "implante" && toInt(s.rd) > 0) {
        rd = Math.max(rd, toInt(s.rd));
      }
    }
    return { rd, shield };
  }

  _attr(key) {
    return toInt(this.atributos[key]?.value);
  }

  /** Mayor puntuación de una categoría de habilidad (incluye las habilidades extra de esa categoría). */
  bestSkill(category) {
    let best = toInt(this.habilidades[category]?.value);
    for (const extra of this.habilidadesExtra ?? []) {
      if (extra.categoria === category) best = Math.max(best, toInt(extra.valor));
    }
    return best;
  }

  _prepareClassic(game) {
    const FOR = this._attr("for"), REF = this._attr("ref"), VOL = this._attr("vol"), INT = this._attr("int");
    const manual = this.isManual;
    const mental = mentalHealthEnabled();
    const { rd, shield } = this._armor();

    const b = this.bonos;
    if (!manual) {
      this.aguante.value = FOR + Math.floor(VOL / 2) + toInt(b.aguante);
      this.resistencia.max = this.aguante.value * 3 + toInt(b.resistencia);
      this.entereza.value = VOL + Math.floor(INT / 2) + toInt(b.entereza);
      this.estabilidadMental.max = mental ? this.entereza.value * 3 : 0;
      this.iniciativa = REF + Math.floor(INT / 2) + toInt(b.iniciativa);
      const combate = this.bestSkill("combate");
      this.danio.cuerpo = Math.floor((combate + FOR) / 4) + toInt(b.danioCuerpo);
      this.danio.distancia = Math.floor(combate / 4) + toInt(b.danioDistancia);
      this.rd = rd + toInt(b.rd);
    } else {
      this.rd = Math.max(toInt(this.rd), rd) + toInt(b.rd);
    }

    // Estado de salud física
    const aguante = Math.max(1, toInt(this.aguante.value));
    const dano = toInt(this.resistencia.value);
    const maxR = toInt(this.resistencia.max) || aguante * 3;
    if (dano < aguante) this._setStatus("resistencia", "Hitos.Salud.Sano", 0);
    else if (dano < 2 * aguante) this._setStatus("resistencia", "Hitos.Salud.Herido", -2);
    else if (dano < maxR) this._setStatus("resistencia", "Hitos.Salud.Incapacitado", -5);
    else this._setStatus("resistencia", "Hitos.Salud.Moribundo", -5);

    // Estado de salud mental
    if (mental) {
      const entereza = Math.max(1, toInt(this.entereza.value));
      const danoM = toInt(this.estabilidadMental.value);
      const maxM = toInt(this.estabilidadMental.max) || entereza * 3;
      if (danoM < entereza) this._setStatus("estabilidadMental", "Hitos.Mental.Cuerdo", 0);
      else if (danoM < 2 * entereza) this._setStatus("estabilidadMental", "Hitos.Mental.Alterado", -2);
      else if (danoM < maxM) this._setStatus("estabilidadMental", "Hitos.Mental.Trastornado", -5);
      else this._setStatus("estabilidadMental", "Hitos.Mental.Enloquecido", -5);
    } else {
      this.estabilidadMental.mod = 0;
      this.estabilidadMental.status = "";
    }

    if (!manual) {
      const defensaBase = this.bestSkill("ffisica") > this.bestSkill("combate") ? this.bestSkill("ffisica") : this.bestSkill("combate");
      this.defensa.normal = REF + defensaBase + 5 + shield + this.woundPenalty + toInt(b.defensa);
      this.defensa.des = this.defensa.normal + toInt(game.defenseUnaware);
    }

    // Trauma Unit: Humanidad y Transhumanismo
    let trans = toInt(this.humanidad.ajuste);
    for (const item of this.parent?.items ?? []) if (item.type === "implante") trans += toInt(item.system.transhumanismo);
    this.humanidad.transhumanismo = trans;
    this.humanidad.value = Math.floor((VOL + INT) / 2);
    this.humanidad.diferencia = this.humanidad.value - trans;
    // Escala de ciberneurosis (Trauma Unit, «Ciberimplantes y ciberneurosis»); los efectos se acumulan.
    const H = this.humanidad.value;
    let estado = "cuerdo", mod = 0, social = 0;
    if (trans > 0) {
      if (trans === H) { estado = "alterado"; social = -2; }
      else if (trans > H && trans < 2 * H) { estado = "inestable"; mod = -2; social = -2; }
      else if (trans === 2 * H) { estado = "grave"; mod = -2; social = -5; }
      else if (trans > 2 * H) { estado = "perdido"; mod = -2; social = -5; }
    }
    this.humanidad.estado = estado;
    this.humanidad.mod = mod;
    this.humanidad.modSocial = social;
  }

  _prepareTaura(game) {
    const FOR = this._attr("for"), REF = this._attr("ref"), VOL = this._attr("vol"), INT = this._attr("int");
    const { rd, shield } = this._armor();
    const t = this.taura;
    for (const c of ["salud", "fatiga", "posicion", "cordura"]) {
      t[c].max = Math.max(0, toInt(t[c].max));
      t[c].value = Math.clamp(toInt(t[c].value), 0, t[c].max);
    }
    const fatigaPerdida = t.fatiga.max - t.fatiga.value;
    this.taura.penalizacionFisica = -(t.salud.max - t.salud.value);
    this.taura.penalizacionSocial = -(t.cordura.max - t.cordura.value);
    const b = this.bonos;
    if (!this.isManual) {
      this.aguante.value = FOR + Math.floor(VOL / 2) + rd - fatigaPerdida + toInt(b.aguante);
      this.iniciativa = REF + Math.floor(INT / 2) + toInt(b.iniciativa);
      this.danio.cuerpo = Math.floor(FOR / 2) + toInt(b.danioCuerpo);
      this.danio.distancia = Math.floor(REF / 2) + toInt(b.danioDistancia);
      this.danio.sobrenatural = Math.floor(toInt(this.drama.max) / 2);
      this.defensa.normal = REF + 5 - Math.floor(rd / 2) + shield + toInt(b.defensa);
      this.defensa.des = this.defensa.normal - 2;
    }
    this.rd = rd + toInt(b.rd);
    // Toxicidad: el Aguante (sin la PA) marca cuánta soporta el cuerpo.
    this.taura.toleranciaToxica = Math.max(0, FOR + Math.floor(VOL / 2));
    this.taura.intoxicado = toInt(t.toxicidad.value) > this.taura.toleranciaToxica;
    // Sin Resistencia clásica: el estado se describe con los niveles de Salud.
    const salud = t.salud.value;
    const key = salud >= t.salud.max ? "Hitos.Salud.Sano" : salud > 1 ? "Hitos.Salud.Herido" : salud === 1 ? "Hitos.Salud.Incapacitado" : "Hitos.Salud.Moribundo";
    this.resistencia.status = game_i18n(key);
    this.resistencia.state = key.split(".").pop().toLowerCase();
    this.resistencia.mod = this.taura.penalizacionFisica;
    this.estabilidadMental.mod = 0;
  }

  _setStatus(path, key, mod) {
    this[path].status = game_i18n(key);
    this[path].mod = mod;
    this[path].state = key.split(".").pop().toLowerCase();
  }

  /** Penalizador total por heridas y estado mental (sistema clásico). */
  get woundPenalty() {
    return toInt(this.resistencia.mod) + (mentalHealthEnabled() ? toInt(this.estabilidadMental.mod) : 0);
  }
}

function game_i18n(key) {
  return globalThis.game?.i18n?.localize?.(key) ?? key;
}

export class HitosNpcData extends HitosCharacterData {
  static defineSchema() {
    return {
      ...super.defineSchema(),
      manual: bool(false),
      secuaz: bool(false),
      ataques: str(),
      especial: html(),
      terror: str(),
      fuente: str()
    };
  }

  get isManual() {
    return this.manual;
  }
}

/* -------------------------------------------- */
/*  Vehículos y organizaciones                  */
/* -------------------------------------------- */

export class HitosVehicleData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...bioSchema(),
      ...hitosSchema(4),
      ...extraFieldsSchema(),
      atributos: schema({
        est: attribute("Hitos.EST"),
        tam: attribute("Hitos.TAM"),
        man: attribute("Hitos.MAN"),
        tec: attribute("Hitos.TEC")
      }),
      caracteristicas: schema({
        blindaje: num(0), defensa: num(0), armamento: num(0), aguante: num(0),
        resistencais: num(0), integridad: num(0)
      }),
      // Daño recibido (Integridad): Resistencia = Aguante × 3
      resistencia: schema({ value: num(0), max: num(0), status: str(), mod: num(0) }),
      especial: str(),
      tripulantes: str(),
      piloto: str()             // UUID del actor que lo pilota (sus Reflejos y habilidades se usan en las tiradas)
    };
  }

  static migrateData(source) {
    cleanNumbers(source, [
      ...["est", "tam", "man", "tec"].map(k => `atributos.${k}.value`),
      "caracteristicas.blindaje", "caracteristicas.defensa", "caracteristicas.armamento",
      "caracteristicas.aguante", "caracteristicas.resistencais", "drama.value", "drama.max"
    ]);
    return super.migrateData(source);
  }

  /** Aguante = Estructura + Tamaño (salvo que se escriba a mano); Resistencia = Aguante × 3. */
  prepareDerivedData() {
    const c = this.caracteristicas;
    const calc = toInt(this.atributos.est?.value) + toInt(this.atributos.tam?.value);
    this.aguante = toInt(c.aguante) || calc;
    this.resistencia.max = toInt(c.resistencais) || this.aguante * 3;
    this.rd = toInt(c.blindaje);
    this.defensa = { normal: toInt(c.defensa), des: toInt(c.defensa) - 2 };
    const ag = Math.max(1, this.aguante);
    const d = toInt(this.resistencia.value);
    const [key, mod] = d < ag ? ["Hitos.Vehiculo.Intacto", 0] : d < 2 * ag ? ["Hitos.Vehiculo.Danado", -2]
      : d < this.resistencia.max ? ["Hitos.Vehiculo.Deteriorado", -5] : ["Hitos.Vehiculo.Siniestro", -5];
    this.resistencia.status = game_i18n(key);
    this.resistencia.mod = mod;
    this.resistencia.state = key.split(".").pop();
  }
}

export class HitosOrganizationData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...bioSchema(),
      ...hitosSchema(4),
      ...extraFieldsSchema(),
      motivacion: str(),
      puntosCreacion: num(15),   // 10 menor, 15 intermedia, 20 mayor (Guía Genérica)
      miembros: array(schema({ uuid: str(), rango: str() })),
      atributos: schema({
        rec: attribute("Hitos.REC"),
        inf: attribute("Hitos.INF"),
        pod: attribute("Hitos.POD"),
        tam: attribute("Hitos.TAM")
      })
    };
  }

  static migrateData(source) {
    cleanNumbers(source, [...["rec", "inf", "pod", "tam"].map(k => `atributos.${k}.value`), "drama.value", "drama.max"]);
    // En la versión anterior las notas eran texto plano en la raíz.
    return super.migrateData(source);
  }
}
