/** Atajos para declarar campos de los modelos de datos. */
const fields = foundry.data.fields;

/** Número tolerante: admite valores antiguos vacíos y los convierte en 0. */
export const num = (initial = 0, options = {}) =>
  new fields.NumberField({ required: true, nullable: true, integer: false, initial, ...options });

export const str = (initial = "", options = {}) =>
  new fields.StringField({ required: true, blank: true, initial, ...options });

export const bool = (initial = false) => new fields.BooleanField({ required: true, initial });

export const html = () => new fields.HTMLField({ required: true, blank: true, initial: "" });

export const schema = (shape, options = {}) => new fields.SchemaField(shape, options);

export const array = (element, options = {}) => new fields.ArrayField(element, { required: true, initial: [], ...options });

/** Convierte cualquier valor en número entero (0 por defecto). */
export function toInt(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.trunc(n) : 0;
}

/** Recorre un objeto de datos en bruto y normaliza las rutas numéricas indicadas. */
export function cleanNumbers(source, paths) {
  for (const path of paths) {
    const value = foundry.utils.getProperty(source, path);
    if (value === undefined) continue;
    if (value === null || value === "" || Number.isNaN(Number(value))) foundry.utils.setProperty(source, path, 0);
    else if (typeof value === "string") foundry.utils.setProperty(source, path, Number(value));
  }
}
