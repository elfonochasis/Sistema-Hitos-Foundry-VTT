/**
 * Traducción de los compendios. El contenido original está en español; si el
 * idioma de los compendios es otro y existe traducción en
 * lang/compendium/<idioma>/<compendio>.json, se sustituyen al vuelo nombres,
 * descripciones y demás textos (sin tocar la base de datos).
 */
const data = {};
let labels = null;
let ready = null;

/** Idioma que se usará para los compendios. */
export function compendiumLanguage() {
  const choice = game.settings.get("hitos", "compendiumLanguage");
  if (choice && choice !== "auto") return choice;
  return ["es", "ca", "gl", "eu"].includes(game.i18n.lang) ? "es" : "en";
}

async function fetchJson(path) {
  try {
    const r = await fetch(path);
    return r.ok ? r.json() : null;
  } catch (err) { return null; }
}

/** Carga las traducciones (se llama en «init»). */
export function loadCompendiumTranslations() {
  const lang = compendiumLanguage();
  if (lang === "es") return (ready = Promise.resolve(false));
  const base = `systems/hitos/lang/compendium/${lang}`;
  ready = (async () => {
    labels = await fetchJson(`${base}/_labels.json`);
    if (!labels) return false;
    await Promise.all(Object.keys(labels.packs ?? {}).map(async name => {
      const json = await fetchJson(`${base}/${name}.json`);
      if (json) data[`hitos.${name}`] = json;
    }));
    return true;
  })();
  return ready;
}

function translateIndex(pack) {
  const t = data[pack.collection];
  if (!t) return;
  for (const entry of pack.index) {
    const tr = t[entry._id];
    if (tr?.name) entry.name = tr.name;
  }
}

/** Traduce un documento recién cargado de un compendio (solo en memoria). */
function translateDocument(pack, doc) {
  const tr = data[pack?.collection]?.[doc?.id];
  if (!tr || doc._hitosTranslated) return doc;
  const update = { ...(tr.fields ?? {}) };
  if (tr.name) update.name = tr.name;
  if (!foundry.utils.isEmpty(update)) doc.updateSource(update);
  for (const [id, u] of Object.entries(tr.items ?? {})) doc.items?.get(id)?.updateSource(u);
  for (const [id, u] of Object.entries(tr.pages ?? {})) doc.pages?.get(id)?.updateSource(u);
  for (const [id, u] of Object.entries(tr.effects ?? {})) doc.effects?.get(id)?.updateSource(u);
  for (const [id, u] of Object.entries(tr.results ?? {})) doc.results?.get(id)?.updateSource(u);
  Object.defineProperty(doc, "_hitosTranslated", { value: true, enumerable: false });
  return doc;
}

/** Aplica las traducciones a los índices y a los documentos que se carguen («setup»). */
export async function applyCompendiumTranslations() {
  if (!(await ready)) return;
  for (const pack of game.packs) {
    if (pack.metadata.packageName !== "hitos") continue;
    const label = labels?.packs?.[pack.metadata.name];
    if (label) pack.metadata.label = label;
    translateIndex(pack);
  }
  const CC = foundry.documents.collections.CompendiumCollection;
  const getIndex = CC.prototype.getIndex;
  CC.prototype.getIndex = async function (...args) {
    const index = await getIndex.apply(this, args);
    translateIndex(this);
    return index;
  };
  const getDocument = CC.prototype.getDocument;
  CC.prototype.getDocument = async function (...args) {
    const doc = await getDocument.apply(this, args);
    return translateDocument(this, doc);
  };
  const getDocuments = CC.prototype.getDocuments;
  CC.prototype.getDocuments = async function (...args) {
    const docs = await getDocuments.apply(this, args);
    for (const d of docs) translateDocument(this, d);
    return docs;
  };
  // Carpetas del directorio de compendios
  for (const folder of game.folders?.filter(f => f.type === "Compendium") ?? []) {
    const n = labels?.folders?.[folder.name];
    if (n) folder.updateSource({ name: n });
  }
  ui.compendium?.render();
}
