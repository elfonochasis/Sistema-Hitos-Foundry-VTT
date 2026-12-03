import { num, str, bool, html, schema, cleanNumbers } from "./fields.mjs";

/** Campos comunes a todos los objetos. */
function base() {
  return {
    description: html(),
    price: str(),
    precioNum: num(0),          // precio numérico (tiendas de Item Piles); si es 0 se deduce del texto
    usos: schema({ value: num(0), max: num(0) }),   // munición, cargas o usos (0 = no se cuentan)
    aspectos: str(),
    fuente: str()
  };
}

export class HitosItemData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return { ...base(), quantity: num(1), weight: num(0) };
  }
  static migrateData(source) {
    cleanNumbers(source, ["quantity", "weight"]);
    return super.migrateData(source);
  }
}

export class HitosWeaponData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...base(),
      kind: str("cuerpo"),        // cuerpo | distancia | sobrenatural
      damage: str("M"),           // fórmula de daño: m, C, M, mM, CM, mCM+1d…
      tipoDanio: str(),           // Taura: A (aplastante), L (lacerante), P (perforante)
      alcance: str(),
      fortaleza: str(),           // Taura: Fortaleza requerida
      equipped: bool(true)
    };
  }
}

export class HitosArmorData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...base(),
      rd: num(0),                 // RD (o Protección de Armadura en Taura)
      defensa: num(0),            // bonificación a la Defensa (escudos)
      tipo: str(),                // Taura: tipo de daño contra el que protege por completo
      fortaleza: str(),
      equipped: bool(false)
    };
  }
  static migrateData(source) {
    cleanNumbers(source, ["rd"]);
    return super.migrateData(source);
  }
}

export class HitosPowerData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      fuerce: bool(),             // Mundo roto: uso menor del tecnochamanismo (Drama y «Agotado», sin tirada)
      ...base(),
      categoria: str("otro"),
      valor: num(0),              // puntuación de la habilidad arcana / poder / Ocultismo del tomo
      atributo: str(""),          // característica sugerida para la tirada
      dificultad: str(),
      coste: str(),
      degeneracion: str(),
      duracion: str(),
      alcance: str(),
      damage: str(),              // daño, si es un poder ofensivo
      componentes: str(),         // pociones, tomos y objetos: componentes o poderes contenidos
      tiradaRequerida: bool(true),
      // Tretas de esgrima (Taura)
      escuela: str(),
      maestria: num(0),
      beneficio: str(),
      perjuicio: str(),
      danioNivel: num(0),         // niveles de daño que suma o resta la treta
      // Rituales que exigen varios éxitos (Mundo roto)
      exitos: new foundry.data.fields.SchemaField({ value: num(0), max: num(1) }),
      alertaAIT: bool(false)      // Unrealms: el glifo alerta siempre a la AIT
    };
  }
}

export class HitosImplantData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...base(),
      zona: str(),
      tipo: str("implante"),      // implante | mutacion
      beneficio: str(),
      coste: num(1),              // coste en puntos de Drama / Transformación
      transhumanismo: num(1),
      rd: num(0),
      damage: str(),
      complicacion: str()
    };
  }
}

export class HitosRaceData extends foundry.abstract.TypeDataModel {
  static defineSchema() {
    return {
      ...base(),
      tipo: str("raza"),          // raza | linaje
      caracteristica: str(),      // característica irreal / bonificación de característica
      rasgoComun: str(),
      rasgos: str(),
      taras: str(),
      ejemplos: str()
    };
  }
}
