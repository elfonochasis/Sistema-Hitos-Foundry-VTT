/**
 * Imitación mínima de Foundry VTT (v13/v14) para pintar las hojas reales de un sistema
 * fuera de Foundry y hacer capturas. Carga el punto de entrada del sistema, lanza los
 * hooks init/setup/ready, crea documentos con sus modelos de datos y pinta las hojas
 * con sus propias plantillas y su propio _prepareContext.
 *
 * Es el mismo archivo en todos los sistemas y módulos de elfonochasis; lo propio de cada
 * paquete va en tools/capturas/capturas.config.mjs.
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";

const requerir = createRequire(import.meta.url);
const buscar = nombre => {
  for (const base of [process.cwd(), path.join(process.cwd(), "tools"), path.dirname(new URL(import.meta.url).pathname), process.env.NODE_MODULES, "/opt/npm-tools/node_modules"].filter(Boolean)) {
    try { return requerir(requerir.resolve(nombre, { paths: [base] })); } catch { /* siguiente */ }
  }
  throw new Error(`Falta el paquete ${nombre}: instálalo con npm install ${nombre}`);
};
const Handlebars = buscar("handlebars");
const { JSDOM } = buscar("jsdom");

// --- DOM ---------------------------------------------------------------------------------
const dom = new JSDOM("<!doctype html><html><head></head><body></body></html>", { url: "http://localhost/game", pretendToBeVisual: true });
for (const k of ["window", "document", "HTMLElement", "Element", "Node", "NodeList", "DocumentFragment", "CustomEvent", "Event", "KeyboardEvent", "MouseEvent", "DOMParser", "getComputedStyle", "requestAnimationFrame", "cancelAnimationFrame", "MutationObserver", "HTMLInputElement", "HTMLSelectElement", "HTMLTextAreaElement", "HTMLFormElement", "HTMLButtonElement", "HTMLImageElement", "SVGElement", "FormData", "Image", "localStorage", "sessionStorage", "customElements"]) {
  if (dom.window[k] !== undefined && globalThis[k] === undefined) {
    try { globalThis[k] = typeof dom.window[k] === "function" && /^[a-z]/.test(k) ? dom.window[k].bind(dom.window) : dom.window[k]; } catch { /* solo lectura */ }
  }
}
try { Object.defineProperty(globalThis, "navigator", { value: dom.window.navigator, configurable: true }); } catch { /* */ }
try { Object.defineProperty(dom.window.document, "fonts", { value: { load: async () => [], ready: Promise.resolve(), check: () => true, add() {}, forEach() {} }, configurable: true }); } catch { /* */ }
globalThis.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} };
globalThis.IntersectionObserver ??= class { observe() {} unobserve() {} disconnect() {} };
globalThis.$ ??= sel => dom.window.document.querySelectorAll(sel);

// --- Utilidades ---------------------------------------------------------------------------
const esObj = v => v !== null && typeof v === "object" && !Array.isArray(v) && !(v instanceof Set) && !(v instanceof Map);
const getProperty = (o, r) => (r ?? "").split(".").reduce((a, k) => (a == null ? undefined : a[k]), o);
const setProperty = (o, r, v) => { const p = r.split("."); const u = p.pop(); let a = o; for (const k of p) a = a[k] ??= {}; a[u] = v; return true; };
const expandObject = o => { const r = {}; for (const [k, v] of Object.entries(o ?? {})) setProperty(r, k, esObj(v) ? expandObject(v) : v); return r; };
const flattenObject = (o, p = "") => Object.entries(o ?? {}).reduce((a, [k, v]) => (esObj(v) && Object.keys(v).length ? Object.assign(a, flattenObject(v, `${p}${k}.`)) : (a[`${p}${k}`] = v), a), {});
const deepClone = v => {
  if (v instanceof Set) return new Set([...v].map(deepClone));
  if (v instanceof Map) return new Map([...v].map(([k, x]) => [k, deepClone(x)]));
  if (Array.isArray(v)) return v.map(deepClone);
  if (esObj(v) && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deepClone(x)]));
  return v;
};
function mergeObject(a, b = {}, { insertKeys = true, insertValues = true, overwrite = true, recursive = true, inplace = true, performDeletions = false } = {}) {
  a = inplace ? a : deepClone(a);
  b = Object.keys(b ?? {}).some(k => k.includes(".")) ? expandObject(b) : b;
  for (const [k, v] of Object.entries(b ?? {})) {
    if (performDeletions && k.startsWith("-=")) { delete a[k.slice(2)]; continue; }
    const existe = k in a;
    if (!existe && !insertKeys) continue;
    if (recursive && esObj(v) && esObj(a[k])) mergeObject(a[k], v, { insertKeys: insertValues, insertValues, overwrite, recursive, inplace: true, performDeletions });
    else if (overwrite || !existe) a[k] = deepClone(v);
  }
  return a;
}
let contador = 0;
const randomID = (n = 16) => `${(++contador).toString(36)}${"x".repeat(n)}`.slice(0, n);
const escapeHTML = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
const isNewerVersion = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }) > 0;
const debounce = (f, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };

// Extensiones que Foundry añade a los tipos nativos.
Math.clamp ??= (v, a, b) => Math.min(Math.max(v, a), b);
Math.clamped ??= Math.clamp;
Number.prototype.signedString ??= function () { return `${this >= 0 ? "+" : ""}${this}`; };
Number.prototype.toNearest ??= function (n = 1) { return Math.round(this / n) * n; };
Number.prototype.between ??= function (a, b) { return this >= a && this <= b; };
Number.prototype.paddedString ??= function (n) { return String(this).padStart(n, "0"); };
String.prototype.capitalize ??= function () { return this.charAt(0).toUpperCase() + this.slice(1); };
String.prototype.titleCase ??= function () { return this.split(" ").map(w => w.capitalize()).join(" "); };
String.prototype.slugify ??= function () { return this.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); };
Array.prototype.partition ??= function (f) { return this.reduce((a, x) => (a[f(x) ? 1 : 0].push(x), a), [[], []]); };
Array.prototype.deepFlatten ??= function () { return this.flat(Infinity); };
Array.prototype.equals ??= function (o) { return JSON.stringify(this) === JSON.stringify(o); };
Array.prototype.findSplice ??= function (f) { const i = this.findIndex(f); return i < 0 ? null : this.splice(i, 1)[0]; };
Array.fromRange ??= (n, d = 0) => Array.from({ length: n }, (_, i) => i + d);
Set.prototype.toObject ??= function () { return [...this]; };
Set.prototype.first ??= function () { return this.values().next().value; };
Set.prototype.filter ??= function (f) { return [...this].filter(f); };
Set.prototype.map ??= function (f) { return [...this].map(f); };
Set.prototype.some ??= function (f) { return [...this].some(f); };
Set.prototype.find ??= function (f) { return [...this].find(f); };

// --- Campos de datos ---------------------------------------------------------------------
class DataField {
  constructor(opciones = {}, contexto = {}) { this.options = opciones; Object.assign(this, opciones); this.fields = undefined; }
  get initialValue() { return this.getInitialValue(); }
  getInitialValue(datos) { const i = this.options.initial; return typeof i === "function" ? i(datos) : deepClone(i ?? this._inicial()); }
  _inicial() { return this.options.nullable ? null : undefined; }
  clean(v, datos) { return v === undefined ? this.getInitialValue(datos) : this._limpiar(v); }
  _limpiar(v) { return v; }
  toObject(v) { return deepClone(v); }
}
class StringField extends DataField { _inicial() { return this.options.nullable && !this.options.blank ? null : ""; } _limpiar(v) { return v == null ? v : String(v); } }
class NumberField extends DataField { _inicial() { return this.options.nullable ? null : (this.options.min ?? 0); } _limpiar(v) { if (v === null || v === "") return this.options.nullable ? null : this.getInitialValue(); const n = Number(v); return Number.isNaN(n) ? this.getInitialValue() : n; } }
class BooleanField extends DataField { _inicial() { return false; } _limpiar(v) { return Boolean(v); } }
class ObjectField extends DataField { _inicial() { return {}; } }
class ArrayField extends DataField {
  constructor(elemento, opciones = {}) { super(opciones); this.element = elemento; }
  _inicial() { return []; }
  _limpiar(v) { const l = Array.isArray(v) ? v : v instanceof Set ? [...v] : Object.values(v ?? {}); return this.element?.clean ? l.map(x => this.element.clean(x)) : l; }
}
class SetField extends ArrayField { _limpiar(v) { return new Set(super._limpiar(v)); } getInitialValue(d) { return new Set(super.getInitialValue(d) ?? []); } }
class SchemaField extends DataField {
  constructor(campos = {}, opciones = {}) { super(opciones); this.fields = campos; for (const [k, f] of Object.entries(campos)) { f.name = k; f.parent = this; } }
  _inicial() { return Object.fromEntries(Object.entries(this.fields).map(([k, f]) => [k, f.getInitialValue()])); }
  getInitialValue(d) { const i = this.options.initial; return i !== undefined ? (typeof i === "function" ? i(d) : deepClone(i)) : this._inicial(); }
  _limpiar(v) { const r = esObj(v) ? { ...v } : {}; for (const [k, f] of Object.entries(this.fields)) r[k] = f.clean(r[k], r); return r; }
  getField(r) { return r.split(".").reduce((a, k) => a?.fields?.[k] ?? a?.element?.fields?.[k], this); }
}
class TypedObjectField extends DataField {
  constructor(elemento, opciones = {}) { super(opciones); this.element = elemento; }
  _inicial() { return {}; }
  _limpiar(v) { return Object.fromEntries(Object.entries(v ?? {}).map(([k, x]) => [k, this.element?.clean ? this.element.clean(x) : x])); }
}
class EmbeddedDataField extends SchemaField {
  constructor(modelo, opciones = {}) { super(modelo?.defineSchema?.() ?? {}, opciones); this.model = modelo; }
}
const campos = {
  DataField, StringField, NumberField, BooleanField, ObjectField, ArrayField, SetField, SchemaField, TypedObjectField, EmbeddedDataField,
  HTMLField: class extends StringField {}, FilePathField: class extends StringField {}, ColorField: class extends StringField { _inicial() { return this.options.nullable ? null : ""; } },
  DocumentUUIDField: class extends StringField { _inicial() { return null; } }, DocumentIdField: class extends StringField { _inicial() { return null; } },
  ForeignDocumentField: class extends StringField { _inicial() { return null; } }, JSONField: class extends StringField {}, JavaScriptField: class extends StringField {},
  AlphaField: class extends NumberField {}, AngleField: class extends NumberField {}, IntegerSortField: class extends NumberField {},
  EmbeddedCollectionField: class extends ArrayField {}, EmbeddedDocumentField: class extends ObjectField {}, AnyField: class extends DataField {},
  DocumentOwnershipField: class extends ObjectField {}, DocumentStatsField: class extends ObjectField {}, ModelValidationError: Error
};

class DataModel {
  static defineSchema() { return {}; }
  static get schema() { return (this._esquema ??= new SchemaField(this.defineSchema())); }
  get schema() { return this.constructor.schema; }
  constructor(datos = {}, { parent = null } = {}) {
    Object.defineProperty(this, "parent", { value: parent, writable: true, enumerable: false });
    Object.defineProperty(this, "_source", { value: this.constructor.schema.clean(this.constructor.migrateData?.(deepClone(datos)) ?? deepClone(datos)), writable: true, enumerable: false });
    Object.assign(this, deepClone(this._source));
  }
  static migrateData(d) { return d; }
  toObject() { return deepClone(this._source); }
  updateSource(c) { mergeObject(this._source, c); Object.assign(this, deepClone(this._source)); return c; }
  static cleanData(d) { return this.schema.clean(d); }
  get invalid() { return false; }
}
class TypeDataModel extends DataModel {
  prepareBaseData() {} prepareDerivedData() {}
  getRollData() { return { ...this }; }
}

// --- Documentos ----------------------------------------------------------------------------
class Collection extends Map {
  get contents() { return [...this.values()]; }
  first() { return this.contents[0]; } last() { return this.contents.at(-1); }
  get size() { return super.size; }
  [Symbol.iterator]() { return this.values(); }
  filter(f) { return this.contents.filter(f); } find(f) { return this.contents.find(f); } map(f) { return this.contents.map(f); }
  some(f) { return this.contents.some(f); } every(f) { return this.contents.every(f); } reduce(f, i) { return this.contents.reduce(f, i); }
  forEach(f) { this.contents.forEach(f); } getName(n) { return this.find(d => d.name === n); }
  get documentsByType() { return this.contents.reduce((a, d) => ((a[d.type] ??= []).push(d), a), {}); }
  get invalidDocumentIds() { return new Set(); }
}
const registro = new Map();
const coleccionDelMundo = n => ({ Actor: game.actors, Item: game.items, JournalEntry: game.journal, Scene: game.scenes, RollTable: game.tables, Macro: game.macros, Folder: game.folders, Playlist: game.playlists, Combat: game.combats, User: game.users })[n] ?? null;
const tipoDe = clase => { for (let c = clase; c; c = Object.getPrototypeOf(c)) if (c.documentName) return c.documentName; return null; };

class Document {
  static get documentName() { return null; }
  get documentName() { return this.constructor.documentName; }
  static get implementation() { return CONFIG[this.documentName]?.documentClass ?? this; }
  static get metadata() { return { name: this.documentName, collection: `${this.documentName?.toLowerCase()}s`, embedded: {} }; }
  static get TYPES() { return Object.keys(CONFIG[this.documentName]?.dataModels ?? game.system?.documentTypes?.[this.documentName] ?? {}); }
  // Lo que se crea sin padre ni compendio entra en la colección del mundo (game.actors, game.journal…).
  static _alMundo(d, op) { if (!op.parent && !op.pack) { const c = coleccionDelMundo(this.documentName); c?.set(d.id, d); Hooks.callAll(`create${this.documentName}`, d, op, game.userId); } return d; }
  static async create(datos, op = {}) { if (Array.isArray(datos)) return this.createDocuments(datos, op); const d = new (this.implementation)(datos, op); return this._alMundo(d, op); }
  static async createDocuments(l = [], op = {}) { return l.map(x => this._alMundo(new (this.implementation)(x, op), op)); }
  static defaultName() { return this.documentName; }
  static getDefaultArtwork() { return { img: "icons/svg/mystery-man.svg" }; }
  constructor(datos = {}, { parent = null, pack = null } = {}) {
    this._id = datos._id ?? randomID();
    this.parent = parent; this.pack = pack;
    this._source = deepClone(datos);
    this._source._id = this._id;
    this._source.flags ??= {};
    this._source.system ??= {};
    this._source.ownership ??= { default: 3 };
    this.apps = {};
    this._construirEmbebidos();
    this.prepareData();
    registro.set(this.uuid, this);
  }
  _construirEmbebidos() {
    this.items = new Collection(); this.effects = new Collection();
    const Item = CONFIG.Item?.documentClass, AE = CONFIG.ActiveEffect?.documentClass;
    if (this.documentName === "Actor" && Item) for (const i of this._source.items ?? []) { const d = new Item(i, { parent: this }); this.items.set(d.id, d); }
    if (AE) for (const e of this._source.effects ?? []) { const d = new AE(e, { parent: this }); this.effects.set(d.id, d); }
    if (this.documentName === "RollTable") { this.results = new Collection(); const TR = doc("TableResult"); for (const r of this._source.results ?? []) { const d = new TR(r, { parent: this }); this.results.set(d.id, d); } }
    if (this.documentName === "JournalEntry") { this.pages = new Collection(); const P = CONFIG.JournalEntryPage?.documentClass; if (P) for (const p of this._source.pages ?? []) { const d = new P(p, { parent: this }); this.pages.set(d.id, d); } }
  }
  get id() { return this._id; }
  get uuid() { return `${this.parent ? `${this.parent.uuid}.` : this.pack ? `Compendium.${this.pack}.` : ""}${this.documentName}.${this.id}`; }
  get name() { return this._source.name ?? ""; } set name(v) { this._source.name = v; }
  get type() { return this._source.type ?? "base"; }
  get img() { return this._source.img ?? this.constructor.getDefaultArtwork?.(this._source)?.img; } set img(v) { this._source.img = v; }
  get flags() { return this._source.flags; }
  get sort() { return this._source.sort ?? 0; }
  get folder() { return null; }
  get ownership() { return this._source.ownership; }
  get isOwner() { return true; } get isEmbedded() { return !!this.parent; } get limited() { return false; } get visible() { return true; } get collection() { return null; }
  get compendium() { return null; } get sheet() { return (this._hoja ??= crearHoja(this)); }
  get permission() { return 3; } get canUserModify() { return () => true; }
  get statuses() { return (this._statuses ??= new Set()); }
  get itemTypes() { const r = Object.fromEntries((Item.TYPES ?? []).map(t => [t, []])); for (const i of this.items ?? []) (r[i.type] ??= []).push(i); return r; }
  get actor() { return this.documentName === "Item" ? this.parent : this.documentName === "Actor" ? this : this.parent?.actor ?? null; }
  get schema() { return new SchemaField({ system: new SchemaField(CONFIG[this.documentName]?.dataModels?.[this.type]?.defineSchema?.() ?? {}) }); }
  testUserPermission() { return true; }
  getUserLevel() { return 3; }
  getFlag(scope, clave) { return getProperty(this.flags, `${scope}.${clave}`); }
  async setFlag(scope, clave, v) { setProperty(this._source.flags, `${scope}.${clave}`, v); this.prepareData(); return this; }
  async unsetFlag(scope, clave) { delete this._source.flags?.[scope]?.[clave]; return this; }
  getRollData() { return this.system?.getRollData?.() ?? { ...(this.system ?? {}) }; }
  prepareData() {
    const Modelo = CONFIG[this.documentName]?.dataModels?.[this.type];
    this.system = Modelo ? new Modelo(this._source.system, { parent: this }) : deepClone(this._source.system);
    this.prepareBaseData?.(); this.system?.prepareBaseData?.();
    for (const d of this.items ?? []) d.prepareData?.();
    this.prepareEmbeddedDocuments?.();
    this.prepareDerivedData?.(); this.system?.prepareDerivedData?.();
  }
  prepareBaseData() {} prepareEmbeddedDocuments() {} prepareDerivedData() {}
  async _preCreate() {} _onCreate() {} async _preUpdate() {} _onUpdate() {} async _preDelete() {} _onDelete() {} _onCreateDescendantDocuments() {} _onUpdateDescendantDocuments() {} _onDeleteDescendantDocuments() {}
  toObject() { const o = deepClone(this._source); if (this.items?.size) o.items = this.items.map(i => i.toObject()); return o; }
  toJSON() { return this.toObject(); }
  clone(c = {}) { return new this.constructor(mergeObject(this.toObject(), c, { inplace: false }), { parent: this.parent }); }
  updateSource(c) { mergeObject(this._source, c, { performDeletions: true }); this.prepareData(); return c; }
  async update(c = {}) { mergeObject(this._source, c, { performDeletions: true }); this.prepareData(); return this; }
  async delete() { this.parent?.items?.delete(this.id); if (!this.parent) coleccionDelMundo(this.documentName)?.delete(this.id); return this; }
  get hasPlayerOwner() { return this._source.hasPlayerOwner ?? Object.entries(this.ownership ?? {}).some(([u, l]) => u !== "default" && u !== game.user?.id && l >= 3); }
  get playersOwned() { return this.hasPlayerOwner; }
  getEmbeddedCollection(n) { return n === "Item" ? this.items : n === "ActiveEffect" ? this.effects : n === "JournalEntryPage" ? (this.pages ??= new Collection()) : n === "TableResult" ? (this.results ??= new Collection()) : (this._otros ??= {})[n] ??= new Collection(); }
  getEmbeddedDocument(n, id) { return this.getEmbeddedCollection(n).get(id); }
  async createEmbeddedDocuments(n, l = []) { const C = CONFIG[n]?.documentClass ?? globalThis[n] ?? doc(n); return l.map(d => { const x = new C(d, { parent: this }); this.getEmbeddedCollection(n).set(x.id, x); Hooks.callAll(`create${n}`, x, {}, game.userId); return x; }); }
  async updateEmbeddedDocuments(n, l = []) { return Promise.all(l.map(c => this.getEmbeddedDocument(n, c._id)?.update(c))); }
  async deleteEmbeddedDocuments(n, ids = []) { for (const id of ids) this.getEmbeddedCollection(n).delete(id); return []; }
  *allApplicableEffects() { yield* this.effects; for (const i of this.items ?? []) yield* i.effects ?? []; }
  get appliedEffects() { return [...this.allApplicableEffects()].filter(e => !e.disabled); }
  get temporaryEffects() { return []; }
  getActiveTokens() { return []; }
  get prototypeToken() { return this._source.prototypeToken ?? { texture: { src: this.img } }; }
  get token() { return null; } get isToken() { return false; }
  render() {} reset() { this.prepareData(); }
  hasStatusEffect(s) { return this.statuses.has(s); }
  toggleStatusEffect() { return true; }
  async toMessage() { return null; }
}
const doc = nombre => ({ [nombre]: class extends Document { static get documentName() { return nombre; } } })[nombre];
const Actor = doc("Actor"), Item = doc("Item"), ActiveEffect = doc("ActiveEffect"), ChatMessage = doc("ChatMessage"), JournalEntry = doc("JournalEntry"),
  JournalEntryPage = doc("JournalEntryPage"), Combat = doc("Combat"), Combatant = doc("Combatant"), User = doc("User"), Folder = doc("Folder"), Scene = doc("Scene"),
  TokenDocument = doc("Token"), Macro = doc("Macro"), RollTable = doc("RollTable"), Playlist = doc("Playlist"), Cards = doc("Cards"), Adventure = doc("Adventure"), Setting = doc("Setting");
ChatMessage.getSpeaker = ({ actor, alias } = {}) => ({ alias: alias ?? actor?.name ?? "Director", actor: actor?.id ?? null });
ChatMessage.getSpeakerActor = s => (s?.actor ? game.actors.get(s.actor) : null) ?? null;
ChatMessage.create = async function (datos = {}, op = {}) {
  const l = await Promise.all((Array.isArray(datos) ? datos : [datos]).map(async d => {
    const m = new (CONFIG.ChatMessage.documentClass ?? ChatMessage)({ ...d, rolls: (d.rolls ?? []).map(r => (r instanceof Roll ? r.toJSON() : r)) });
    m._rolls = (d.rolls ?? []).map(r => (r instanceof Roll ? r : Roll.fromData(r)));
    Hooks.call("preCreateChatMessage", m, m._source, op, game.userId);
    capturas.mensajes.push(m); game.messages.set(m.id, m); Hooks.callAll("createChatMessage", m, op, game.userId); return m;
  }));
  return Array.isArray(datos) ? l : l[0];
};
Object.defineProperties(ChatMessage.prototype, {
  content: { get() { return this._source.content ?? ""; }, set(v) { this._source.content = v; } },
  speaker: { get() { return this._source.speaker ?? {}; } },
  rolls: { get() { return this._rolls ?? []; } },
  isRoll: { get() { return !!this._rolls?.length; } },
  alias: { get() { return this.speaker?.alias ?? "Director"; } },
  author: { get() { return game.user; } }, user: { get() { return game.user; } },
  isAuthor: { get() { return true; } }, isContentVisible: { get() { return true; } }, whisper: { get() { return this._source.whisper ?? []; } },
  blind: { get() { return !!this._source.blind; } }, timestamp: { get() { return Date.now(); } }, style: { get() { return this._source.style ?? 0; } }
});
ChatMessage.prototype.getRollData = function () { return {}; };
ChatMessage.prototype.renderHTML = async function () {
  const li = document.createElement("li");
  li.className = `chat-message message flexcol${this.isRoll ? " roll" : ""}${this.whisper.length ? " whisper" : ""}`; li.dataset.messageId = this.id;
  let contenido = this.content; if (!contenido && this.isRoll) contenido = (await Promise.all(this.rolls.map(r => r.render()))).join("");
  li.innerHTML = `<header class="message-header flexrow"><h4 class="message-sender noborder">${escapeHTML(this.alias)}</h4><span class="message-metadata"><time class="message-timestamp">ahora</time></span></header><div class="message-content">${contenido}</div>`;
  Hooks.callAll("renderChatMessageHTML", this, li, { message: this, user: game.user, canDelete: true, canClose: false, author: game.user, alias: this.alias, isWhisper: false, whisperTo: "" });
  return li;
};
ChatMessage.prototype.getHTML = async function () { return this.renderHTML(); };
ChatMessage.applyRollMode = d => d;
ChatMessage.getWhisperRecipients = () => [];
Object.defineProperty(ActiveEffect.prototype, "disabled", { get() { return !!this._source.disabled; } });
Object.defineProperty(ActiveEffect.prototype, "changes", { get() { return this._source.changes ?? []; } });
Object.defineProperty(ActiveEffect.prototype, "isSuppressed", { get() { return false; } });
Object.defineProperty(ActiveEffect.prototype, "active", { get() { return !this.disabled; } });

// --- Aplicaciones --------------------------------------------------------------------------
const opcionesPorDefecto = clase => {
  const cadena = []; for (let c = clase; c && c !== Function.prototype; c = Object.getPrototypeOf(c)) if (Object.hasOwn(c, "DEFAULT_OPTIONS")) cadena.unshift(c.DEFAULT_OPTIONS);
  return cadena.reduce((a, o) => {
    const c = deepClone(o);
    if (c.classes) { a.classes = [...new Set([...(a.classes ?? []), ...c.classes])]; delete c.classes; }
    return mergeObject(a, c);
  }, {});
};
class ApplicationV2 {
  static DEFAULT_OPTIONS = { id: "app-{id}", classes: [], tag: "div", window: { title: "", icon: "", frame: true, positioned: true, controls: [], resizable: false }, actions: {}, form: {}, position: {} };
  static RENDER_STATES = { ERROR: -3, CLOSING: -2, CLOSED: -1, NONE: 0, RENDERING: 1, RENDERED: 2 };
  static BASE_APPLICATION = ApplicationV2;
  static emittedEvents = [];
  static TABS = {};
  constructor(opciones = {}) {
    this.options = mergeObject(opcionesPorDefecto(this.constructor), deepClone(opciones));
    this.options.id = String(this.options.id ?? "app").replace("{id}", randomID(8));
    this.position = { ...(this.options.position ?? {}) };
    this.tabGroups = {};
    for (const [g, t] of Object.entries(this.constructor.TABS ?? {})) this.tabGroups[g] = t.initial ?? t.tabs?.[0]?.id;
    this.element = null; this.state = 0; this.rendered = false;
  }
  get id() { return this.options.id; } get title() { return game.i18n.localize(this.options.window?.title ?? ""); }
  get window() { return { title: this.title, icon: this.options.window?.icon }; }
  get classList() { return this.element?.classList; } get form() { return this.element?.querySelector("form") ?? this.element; }
  get isEditable() { return true; } get isVisible() { return true; } get minimized() { return false; }
  async _prepareContext() { return {}; }
  async _preFirstRender() {} async _preRender() {} async _onFirstRender() {} async _onRender() {} _onClose() {} _attachFrameListeners() {} _configureRenderOptions() {}
  _prepareTabs(grupo) {
    const def = this.constructor.TABS?.[grupo]; if (!def) return {};
    this.tabGroups[grupo] ??= def.initial ?? def.tabs?.[0]?.id;
    return Object.fromEntries((def.tabs ?? []).map(t => { const activo = this.tabGroups[grupo] === t.id; return [t.id, { ...t, group: grupo, active: activo, cssClass: activo ? "active" : "", label: game.i18n.localize(t.label ?? (def.labelPrefix ? `${def.labelPrefix}.${t.id}` : "")), icon: t.icon }]; }));
  }
  changeTab(tab, grupo) { this.tabGroups[grupo] = tab; }
  async _renderHTML() { return ""; }
  _replaceHTML(r, c) { if (typeof r === "string") c.innerHTML = r; else if (r instanceof dom.window.Node) c.replaceChildren(r); }
  async render(op = {}) {
    const opciones = typeof op === "boolean" ? { force: op } : op;
    this._configureRenderOptions?.(opciones);
    const contexto = await this._prepareContext(opciones);
    const resultado = await this._renderHTML(contexto, opciones);
    const ventana = document.createElement(this.options.tag === "form" ? "form" : "div");
    ventana.id = this.id;
    ventana.className = ["application", ...(this.options.classes ?? [])].join(" ");
    ventana.innerHTML = `<header class="window-header"><i class="window-icon ${this.options.window?.icon ?? ""}"></i><h1 class="window-title">${escapeHTML(this.title)}</h1><button type="button" class="header-control icon" data-action="toggleControls"><i class="fa-solid fa-ellipsis-vertical"></i></button><button type="button" class="header-control icon" data-action="close"><i class="fa-solid fa-xmark"></i></button></header><section class="window-content"></section>`;
    this.element = ventana;
    this._replaceHTML(resultado, ventana.querySelector(".window-content"), opciones);
    document.body.append(ventana);
    for (const f of [this._onFirstRender, this._onRender]) { try { await f.call(this, contexto, opciones); } catch (e) { avisos.push(`${this.constructor.name}: ${e.message}`); } }
    this.rendered = true; this.state = 2;
    return this;
  }
  async close() { this.element?.remove(); this.rendered = false; }
  setPosition(p) { Object.assign(this.position, p); return this.position; }
  bringToFront() {} minimize() {} maximize() {} addEventListener() {} removeEventListener() {} dispatchEvent() {}
  static async wait() { return null; }
}
const HandlebarsApplicationMixin = Base => class extends Base {
  static PARTS = {};
  get parts() { return (this._partes ??= {}); }
  _configureRenderParts() {
    const cadena = []; for (let c = this.constructor; c && c !== Function.prototype; c = Object.getPrototypeOf(c)) if (Object.hasOwn(c, "PARTS")) { cadena.unshift(c.PARTS); }
    return deepClone(Object.assign({}, cadena.at(-1) ?? {}));
  }
  _configureRenderOptions(op) { super._configureRenderOptions?.(op); op.parts ??= Object.keys(this._configureRenderParts(op)); }
  async _preparePartContext(id, contexto) { contexto.partId = `${this.id}-${id}`; return contexto; }
  async _renderHTML(contexto, op) {
    const partes = this._configureRenderParts(op);
    const html = {};
    for (const id of op.parts ?? Object.keys(partes)) {
      const p = partes[id]; if (!p) continue;
      const ctx = await this._preparePartContext(id, { ...contexto }, op);
      let out = "";
      try { out = await renderTemplate(p.template, ctx); } catch (e) { avisos.push(`plantilla ${p.template}: ${e.message}`); }
      const t = document.createElement("template"); t.innerHTML = out.trim();
      const el = t.content.firstElementChild ?? document.createElement("div");
      el.dataset.applicationPart = id;
      for (const c of p.classes ?? []) el.classList.add(c);
      if (p.scrollable) el.classList.add("scrollable");
      html[id] = el;
    }
    return html;
  }
  _replaceHTML(r, c) { if (r && !(typeof r === "string") && !(r instanceof dom.window.Node)) c.replaceChildren(...Object.values(r)); else super._replaceHTML(r, c); }
};
class DocumentSheetV2 extends ApplicationV2 {
  static DEFAULT_OPTIONS = { classes: ["sheet"], tag: "form", window: { resizable: true }, form: { submitOnChange: true }, sheetConfig: true, document: null };
  constructor(op = {}) { super(op); this.document = op.document; this.options.id = `${this.constructor.name}-${this.document?.id ?? randomID(6)}`; }
  get title() { return this.document?.name ?? super.title; }
  get isEditable() { return true; }
  get actor() { return this.document?.documentName === "Actor" ? this.document : this.document?.actor ?? this.document?.parent; }
  get item() { return this.document; } get token() { return null; }
  async _prepareContext(op) { return { ...(await super._prepareContext(op)), document: this.document, source: this.document?._source, fields: this.document?.schema?.fields ?? {}, systemFields: this.document?.schema?.fields?.system?.fields ?? {}, editable: true, user: game.user, rootId: this.id, owner: true, limited: false, isGM: true }; }
  async submit() {}
}
class ActorSheetV2 extends DocumentSheetV2 { get actor() { return this.document; } }
class ItemSheetV2 extends DocumentSheetV2 { get item() { return this.document; } get actor() { return this.document?.parent ?? null; } }
// Diálogos: se pintan como en Foundry, se guardan en capturas.dialogos y se pulsa el botón por defecto (o lo que diga responder()).
const capturas = { dialogos: [], mensajes: [], respuesta: null };
class DialogV2 extends ApplicationV2 {
  static DEFAULT_OPTIONS = { classes: ["dialog"], tag: "dialog", window: { frame: true, positioned: true, minimizable: false }, buttons: [], content: "", modal: false };
  async _renderHTML() {
    const botones = (this.options.buttons ?? []).map(b => `<button type="${b.type ?? "submit"}" data-action="${b.action}" class="${[b.class, b.default ? "default" : ""].filter(Boolean).join(" ")}" ${b.disabled ? "disabled" : ""}>${b.icon ? `<i class="${b.icon}"></i>` : ""}<span>${escapeHTML(game.i18n.localize(b.label ?? ""))}</span></button>`).join("");
    const contenido = this.options.content instanceof dom.window.Node ? this.options.content.outerHTML : (this.options.content ?? "");
    return `<form class="dialog-form standard-form" autocomplete="off"><div class="dialog-content standard-form">${contenido}</div><footer class="form-footer">${botones}</footer></form>`;
  }
  async render(op) { await super.render(op); this.element.classList.add("dialog"); if (this.options.position?.width) this.element.style.width = `${this.options.position.width}px`; return this; }
  static async _capturar(opciones, porDefecto) {
    const d = new this(opciones);
    await d.render({ force: true });
    let r;
    if (capturas.respuesta) r = await capturas.respuesta(d, opciones);
    // Se guarda después de responder, para que la captura muestre lo elegido.
    for (const el of d.element.querySelectorAll("input")) { if (el.type === "checkbox" || el.type === "radio") el.toggleAttribute("checked", el.checked); else el.setAttribute("value", el.value); }
    for (const el of d.element.querySelectorAll("select")) for (const o of el.options) o.toggleAttribute("selected", o.selected);
    capturas.dialogos.push({ titulo: d.title, html: d.element.outerHTML });
    if (r === undefined) {
      const lista = opciones.buttons ?? [];
      const b = lista.find(x => x.default) ?? lista[0];
      const boton = b ? d.element.querySelector(`button[data-action="${b.action}"]`) : null;
      try { r = b?.callback ? await b.callback(new dom.window.Event("submit"), boton, d) : (b ? b.action : porDefecto); } catch (e) { avisos.push(`diálogo ${d.title}: ${e.message}`); r = null; }
      if (r === undefined) r = b?.action ?? porDefecto;
    }
    d.element.remove();
    return r;
  }
  static async wait(o = {}) { return this._capturar(o, null); }
  static async prompt(o = {}) { return this._capturar({ ...o, buttons: [{ action: "ok", label: "OK", icon: "fa-solid fa-check", default: true, ...(o.ok ?? {}) }] }, "ok"); }
  static async confirm(o = {}) { const r = await this._capturar({ ...o, buttons: [{ action: "yes", label: "Sí", icon: "fa-solid fa-check", default: true, callback: () => true, ...(o.yes ?? {}) }, { action: "no", label: "No", icon: "fa-solid fa-xmark", callback: () => false, ...(o.no ?? {}) }] }, true); return r; }
  static async input(o = {}) { return this._capturar({ ...o, buttons: [{ action: "ok", label: "OK", default: true, callback: (e, b) => new FormDataExtended(b.form).object, ...(o.ok ?? {}) }] }, null); }
}
// Lee un formulario como FormDataExtended (números, casillas y radios incluidos).
class FormDataExtended {
  constructor(form) {
    this.object = {};
    for (const el of form?.elements ?? []) {
      if (!el.name || el.disabled) continue;
      if (el.type === "checkbox") { this.object[el.name] = el.checked; continue; }
      if (el.type === "radio") { if (el.checked) this.object[el.name] = el.value; else this.object[el.name] ??= null; continue; }
      if (el.tagName === "SELECT" && el.multiple) { this.object[el.name] = [...el.selectedOptions].map(o => o.value); continue; }
      const v = el.value; this.object[el.name] = ["number", "range"].includes(el.type) || el.dataset.dtype === "Number" ? (v === "" ? null : Number(v)) : v;
    }
  }
}

const hojas = { Actor: [], Item: [], JournalEntryPage: [] };
const registrarHoja = (tipoDoc, alcance, clase, op = {}) => { const n = typeof tipoDoc === "string" ? tipoDoc : tipoDe(tipoDoc) ?? "Actor"; (hojas[n] ??= []).push({ clase, ...op }); };
function crearHoja(documento) {
  const lista = hojas[documento.documentName] ?? [];
  const e = lista.find(h => h.types?.includes(documento.type) && h.makeDefault) ?? lista.find(h => h.types?.includes(documento.type)) ?? lista.find(h => !h.types && h.makeDefault) ?? lista.find(h => !h.types);
  return e ? new e.clase({ document: documento }) : null;
}

// --- Plantillas ----------------------------------------------------------------------------
let RAIZ = process.cwd(), PREFIJO = "systems/x/";
const plantillas = new Map();
// Plantillas del núcleo de Foundry que usan los sistemas.
const NUCLEO = {
  "templates/generic/tab-navigation.hbs": `<nav class="tabs {{tabs.cssClass}}" data-group="{{#each tabs}}{{#if @first}}{{group}}{{/if}}{{/each}}">{{#each tabs}}<a class="item {{cssClass}}" data-action="tab" data-group="{{group}}" data-tab="{{id}}">{{#if icon}}<i class="{{icon}}"></i>{{/if}}{{#if label}} <span>{{localize label}}</span>{{/if}}</a>{{/each}}</nav>`,
  "templates/generic/form-footer.hbs": `<footer class="form-footer">{{#each buttons}}<button type="{{type}}" {{#if name}}name="{{name}}"{{/if}} class="{{cssClass}}">{{#if icon}}<i class="{{icon}}"></i>{{/if}}<span>{{localize label}}</span></button>{{/each}}</footer>`
};
// Lee una plantilla y registra antes los parciales que cita por ruta (Foundry los precarga).
const leerPlantilla = r => {
  const texto = NUCLEO[r.replace(/^\//, "")] ?? fs.readFileSync(resolverRuta(r), "utf8");
  for (const [, p] of texto.matchAll(/\{\{~?#?>\s*["']?([\w./-]+\.(?:hbs|html))["']?/g)) {
    if (!Handlebars.partials[p]) try { Handlebars.registerPartial(p, ""); Handlebars.registerPartial(p, leerPlantilla(p)); } catch { /* */ }
  }
  return texto;
};
const resolverRuta = r => { r = r.replace(/^\//, ""); return r.startsWith(PREFIJO) ? path.join(RAIZ, r.slice(PREFIJO.length)) : path.join(RAIZ, r); };
async function getTemplate(ruta) {
  if (!plantillas.has(ruta)) plantillas.set(ruta, Handlebars.compile(leerPlantilla(ruta)));
  return plantillas.get(ruta);
}
async function loadTemplates(rutas) {
  const pares = Array.isArray(rutas) ? rutas.map(r => [r, r]) : Object.entries(rutas);
  for (const [nombre, r] of pares) { try { Handlebars.registerPartial(nombre, leerPlantilla(r)); if (nombre !== r) Handlebars.registerPartial(r, leerPlantilla(r)); } catch (e) { avisos.push(`parcial ${r}: ${e.message}`); } }
  return [];
}
async function renderTemplate(ruta, datos) {
  if (!Handlebars.partials[ruta]) try { Handlebars.registerPartial(ruta, leerPlantilla(ruta)); } catch { /* */ }
  return (await getTemplate(ruta))(datos, { allowProtoPropertiesByDefault: true, allowProtoMethodsByDefault: true });
}
const SafeString = Handlebars.SafeString;
const atributos = h => Object.entries(h ?? {}).filter(([, v]) => v !== false && v != null).map(([k, v]) => (v === true ? k : `${k}="${escapeHTML(v)}"`)).join(" ");
const ayudantes = {
  localize: (k, o) => new SafeString(o?.hash && Object.keys(o.hash).length ? game.i18n.format(k, o.hash) : game.i18n.localize(k)),
  concat: (...a) => a.slice(0, -1).join(""),
  eq: (a, b) => a === b, ne: (a, b) => a !== b, lt: (a, b) => a < b, gt: (a, b) => a > b, lte: (a, b) => a <= b, gte: (a, b) => a >= b,
  and: (...a) => a.slice(0, -1).every(Boolean), or: (...a) => a.slice(0, -1).some(Boolean), not: a => !a,
  ifThen: (c, a, b) => (c ? a : b), json: o => JSON.stringify(o), object: o => o?.hash ?? {}, array: (...a) => a.slice(0, -1),
  add: (a, b) => Number(a) + Number(b), subtract: (a, b) => Number(a) - Number(b), multiply: (a, b) => Number(a) * Number(b), divide: (a, b) => Number(a) / Number(b),
  checked: v => (v ? "checked" : ""), disabled: v => (v ? "disabled" : ""),
  numberFormat: (v, o) => { const { decimals = 0, sign = false } = o?.hash ?? {}; const n = Number(v ?? 0); const s = n.toFixed(decimals); return sign && n >= 0 ? `+${s}` : s; },
  timeSince: () => "ahora",
  editor: (contenido, o) => new SafeString(`<div class="editor"><div class="editor-content" data-edit="${o?.hash?.target ?? ""}">${contenido ?? ""}</div></div>`),
  filePicker: () => new SafeString(`<button type="button" class="file-picker"><i class="fas fa-file-import"></i></button>`),
  selectOptions: (opciones, o) => {
    const { selected = null, blank = null, localize = false, valueAttr, labelAttr, nameAttr, sort } = o?.hash ?? {};
    const sel = Array.isArray(selected) ? selected.map(String) : [String(selected)];
    let l = Array.isArray(opciones) ? opciones.map(x => (typeof x === "object" ? { value: x[valueAttr ?? nameAttr ?? "value"], label: x[labelAttr ?? "label"] } : { value: x, label: x }))
      : Object.entries(opciones ?? {}).map(([k, v]) => (typeof v === "object" ? { value: valueAttr ? v[valueAttr] : k, label: v[labelAttr ?? "label"] ?? v.name ?? k } : { value: k, label: v }));
    if (sort) l = l.sort((a, b) => String(a.label).localeCompare(String(b.label)));
    const t = s => (localize ? game.i18n.localize(s) : s);
    return new SafeString(`${blank !== null ? `<option value="">${escapeHTML(t(blank))}</option>` : ""}${l.map(x => `<option value="${escapeHTML(x.value)}" ${sel.includes(String(x.value)) ? "selected" : ""}>${escapeHTML(t(x.label))}</option>`).join("")}`);
  },
  select: function (sel, o) { const h = o.fn(this); return h.replace(new RegExp(`value=["']${String(sel).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}["']`), "$& selected"); },
  radioBoxes: (n, opciones, o) => new SafeString(Object.entries(opciones ?? {}).map(([k, v]) => `<label class="checkbox"><input type="radio" name="${n}" value="${k}" ${String(o?.hash?.checked) === k ? "checked" : ""}> ${escapeHTML(v)}</label>`).join("")),
  colorPicker: o => new SafeString(`<input type="color" name="${o?.hash?.name ?? ""}" value="${o?.hash?.value ?? "#000000"}">`),
  rangePicker: o => new SafeString(`<input type="range" name="${o?.hash?.name ?? ""}" value="${o?.hash?.value ?? 0}" min="${o?.hash?.min ?? 0}" max="${o?.hash?.max ?? 1}">`),
  numberInput: (v, o) => new SafeString(`<input type="number" value="${v ?? ""}" ${atributos(o?.hash)}>`),
  formInput: (campo, o) => entrada(campo, o?.hash ?? {}),
  formField: (campo, o) => new SafeString(`<div class="form-group"><label>${escapeHTML(game.i18n.localize(o?.hash?.label ?? campo?.label ?? ""))}</label><div class="form-fields">${entrada(campo, o?.hash ?? {})}</div></div>`),
  formGroup: (campo, o) => ayudantes.formField(campo, o),
  "editor-content": c => c
};
function entrada(campo, h) {
  const v = h.value ?? campo?.initial ?? "";
  const nombre = h.name ?? campo?.fieldPath ?? "";
  if (campo instanceof BooleanField) return new SafeString(`<input type="checkbox" name="${nombre}" ${v ? "checked" : ""}>`);
  const opciones = h.choices ?? campo?.choices;
  if (opciones) return new SafeString(`<select name="${nombre}">${ayudantes.selectOptions(typeof opciones === "function" ? opciones() : opciones, { hash: { selected: v, localize: h.localize, blank: h.blank } })}</select>`);
  if (campo instanceof NumberField) return new SafeString(`<input type="number" name="${nombre}" value="${escapeHTML(v)}">`);
  if (campo instanceof campos.HTMLField) return new SafeString(`<div class="editor-content">${v}</div>`);
  return new SafeString(`<input type="text" name="${nombre}" value="${escapeHTML(v)}" placeholder="${escapeHTML(h.placeholder ?? "")}">`);
}
for (const [k, f] of Object.entries(ayudantes)) Handlebars.registerHelper(k, f);

// --- Ajustes, idioma y juego ----------------------------------------------------------------
const avisos = [];
process.on("unhandledRejection", e => avisos.push(`promesa: ${e?.message ?? e}`));
const ajustes = new Map(), valoresAjustes = new Map();
// Textos del núcleo de Foundry que usan los paquetes (en español).
let traducciones = {
  DOCUMENT: { Actor: "Actor", Actors: "Actores", Item: "Objeto", Items: "Objetos", JournalEntry: "Diario", JournalEntries: "Diarios", Scene: "Escena", Scenes: "Escenas", RollTable: "Tabla", RollTables: "Tablas", Macro: "Macro", Macros: "Macros", ChatMessage: "Mensaje", Playlist: "Lista", Cards: "Cartas", Folder: "Carpeta" },
  Close: "Cerrar", Cancel: "Cancelar", Confirm: "Confirmar", Yes: "Sí", No: "No", Save: "Guardar", Delete: "Borrar", Edit: "Editar", Roll: "Tirar", Submit: "Aceptar", Name: "Nombre", None: "Ninguno",
  COMMON: { Close: "Cerrar", Cancel: "Cancelar", Confirm: "Confirmar", Yes: "Sí", No: "No", Save: "Guardar", Delete: "Borrar", Edit: "Editar", Name: "Nombre", None: "Ninguno", Roll: "Tirar" },
  CHAT: { RollPublic: "Tirada pública", RollPrivate: "Tirada privada del DJ", RollBlind: "Tirada a ciegas", RollSelf: "Solo para mí" }
};
const traducir = k => { if (typeof k !== "string") return k ?? ""; const v = getProperty(traducciones, k) ?? traducciones[k]; return typeof v === "string" ? v : k; };
class Hooks {
  static _ev = {};
  static on(n, f) { (this._ev[n] ??= []).push({ f, una: false }); return this._ev[n].length; }
  static once(n, f) { (this._ev[n] ??= []).push({ f, una: true }); return this._ev[n].length; }
  static off() {}
  static callAll(n, ...a) { for (const h of [...(this._ev[n] ?? [])]) { try { h.f(...a); } catch (e) { avisos.push(`hook ${n}: ${e.message}`); } if (h.una) this._ev[n] = this._ev[n].filter(x => x !== h); } return true; }
  static call(n, ...a) { for (const h of [...(this._ev[n] ?? [])]) { let r; try { r = h.f(...a); } catch (e) { avisos.push(`hook ${n}: ${e.message}`); } if (h.una) this._ev[n] = this._ev[n].filter(x => x !== h); if (r === false) return false; } return true; }
}
// Tiradas: los dados salen de una cola fijada por la configuración (fijarDados) y, si se acaba, de un generador con semilla.
const colaDados = []; let semilla = 7;
const siguienteDado = caras => { if (colaDados.length) { const v = colaDados.shift(); return Math.min(caras, Math.max(1, v)); } semilla = (semilla * 16807) % 2147483647; return 1 + (semilla % caras); };
class RollTerm { constructor(o = {}) { this.options = o.options ?? {}; this._evaluated = false; } get total() { return 0; } get expression() { return ""; } get formula() { return this.expression; } get isDeterministic() { return true; } }
class NumericTerm extends RollTerm { constructor({ number = 0, options } = {}) { super({ options }); this.number = Number(number); } get total() { return this.number; } get expression() { return String(this.number); } }
class OperatorTerm extends RollTerm { constructor({ operator = "+", options } = {}) { super({ options }); this.operator = operator; } get expression() { return ` ${this.operator} `; } }
class DiceTerm extends RollTerm {
  constructor({ number = 1, faces = 6, modifiers = [], results = [], options } = {}) { super({ options }); this.number = number; this.faces = faces; this.modifiers = modifiers; this.results = results; }
  get denomination() { return "d"; } get expression() { return `${this.number}d${this.faces}${this.modifiers.join("")}`; } get isDeterministic() { return false; }
  get values() { return this.results.filter(r => r.active).map(r => r.result); }
  get total() { return this.values.reduce((a, b) => a + b, 0); }
  async evaluate() { return this.evaluateSync(); }
  evaluateSync() {
    if (!this._evaluated) {
      this.results = Array.from({ length: this.number }, () => ({ result: siguienteDado(this.faces), active: true }));
      for (const m of this.modifiers) { const k = /^(kh|kl|k|dh|dl)(\d*)$/.exec(m); if (!k) continue; const n = Number(k[2] || 1); const orden = [...this.results].sort((a, b) => a.result - b.result);
        const quitar = k[1] === "kh" || k[1] === "k" ? orden.slice(0, orden.length - n) : k[1] === "kl" ? orden.slice(n) : k[1] === "dh" ? orden.slice(-n) : orden.slice(0, n);
        for (const r of quitar) { r.active = false; r.discarded = true; } }
      this._evaluated = true;
    }
    return this;
  }
  roll() { const r = { result: siguienteDado(this.faces), active: true }; this.results.push(r); return r; }
  getResultLabel(r) { return String(r.result); } getResultCSS(r) { return ["die", `d${this.faces}`, r.result === this.faces ? "max" : r.result === 1 ? "min" : ""]; }
  static fromParseNode() { return new this(); }
}
class Die extends DiceTerm {}
class Roll {
  constructor(formula = "0", datos = {}, opciones = {}) {
    this.data = datos; this.options = opciones; this._evaluated = false; this._total = 0;
    this._formula = Roll.replaceFormulaData(String(formula), datos);
    this.terms = Roll.parse(this._formula);
  }
  static replaceFormulaData(f, d = {}) { return String(f).replace(/@([\w.]+)/g, (_, k) => { const v = getProperty(d, k); return v === undefined || v === null || typeof v === "object" ? "0" : String(v); }); }
  static parse(f) {
    const terms = [];
    for (const [, op, dados, num] of String(f).replace(/\s+/g, "").matchAll(/([+\-*/])|(\d*d\d+(?:(?:kh|kl|dh|dl|k)\d*)*)|(\d+(?:\.\d+)?)/gi)) {
      if (op) terms.push(new OperatorTerm({ operator: op }));
      else if (dados) { const m = /^(\d*)d(\d+)(.*)$/i.exec(dados); terms.push(new Die({ number: Number(m[1] || 1), faces: Number(m[2]), modifiers: m[3] ? m[3].match(/(kh|kl|dh|dl|k)\d*/g) : [] })); }
      else terms.push(new NumericTerm({ number: num }));
    }
    return terms.length ? terms : [new NumericTerm({ number: 0 })];
  }
  get dice() { return this.terms.filter(t => t instanceof DiceTerm); }
  get formula() { return this.terms.map(t => t.expression).join("").trim(); }
  get total() { return this._total; } set total(v) { this._total = v; }
  get result() { return this.terms.map(t => t instanceof OperatorTerm ? t.operator : t.total).join(" "); }
  get isDeterministic() { return this.terms.every(t => t.isDeterministic); }
  async evaluate() { return this.evaluateSync(); }
  evaluateSync() {
    for (const t of this.terms) t.evaluateSync?.();
    let expr = this.terms.map(t => t instanceof OperatorTerm ? t.operator : t.total).join("");
    try { this._total = Number(Function(`"use strict";return (${expr || 0})`)()); } catch { this._total = 0; }
    this._evaluated = true; return this;
  }
  async roll() { return this.evaluate(); }
  async render() {
    const partes = this.dice.map(d => `<section class="tooltip-part"><div class="dice"><header class="part-header flexrow"><span class="part-formula">${d.expression}</span><span class="part-total">${d.total}</span></header><ol class="dice-rolls">${d.results.map(r => `<li class="roll ${d.getResultCSS(r).join(" ")}${r.discarded ? " discarded" : ""}">${r.result}</li>`).join("")}</ol></div></section>`).join("");
    return `<div class="dice-roll"><div class="dice-result"><div class="dice-formula">${escapeHTML(this.formula)}</div><div class="dice-tooltip">${partes}</div><h4 class="dice-total">${this.total}</h4></div></div>`;
  }
  async getTooltip() { return ""; }
  async toMessage(datos = {}) { return ChatMessage.create({ ...datos, rolls: [this], content: datos.content ?? (await this.render()) }); }
  toJSON() { return { class: "Roll", formula: this.formula, total: this.total, terms: this.terms.map(t => ({ class: t.constructor.name, number: t.number, faces: t.faces, results: t.results, operator: t.operator })) }; }
  clone() { return new this.constructor(this._formula, this.data, this.options); }
  static validate(f) { return /^[\d\sd+\-*/().@\w]*$/i.test(String(f)); }
  static fromData(d) { const r = new Roll(d.formula); r.evaluateSync(); return r; }
  static async create(f, d, o) { return new Roll(f, d, o); } static get defaultImplementation() { return Roll; }
  static safeEval(e) { try { return Number(Function(`"use strict";return (${e})`)()); } catch { return 0; } }
  static fromTerms(terms) { const r = new Roll("0"); r.terms = terms; return r; }
}

function instalarGlobales({ raiz, sistema, idioma = "es" }) {
  RAIZ = raiz;
  const tipo = fs.existsSync(path.join(raiz, "system.json")) ? "system" : "module";
  const manifiesto = JSON.parse(fs.readFileSync(path.join(raiz, `${tipo}.json`), "utf8"));
  PREFIJO = `${tipo === "system" ? "systems" : "modules"}/${manifiesto.id}/`;
  for (const l of manifiesto.languages ?? []) if (l.lang === idioma) try { traducciones = mergeObject(traducciones, JSON.parse(fs.readFileSync(path.join(raiz, l.path), "utf8"))); } catch { /* */ }

  const utils = { mergeObject, getProperty, setProperty, hasProperty: (o, r) => getProperty(o, r) !== undefined, expandObject, flattenObject, deepClone, duplicate: v => JSON.parse(JSON.stringify(v)), randomID, escapeHTML, isNewerVersion, debounce, throttle: debounce,
    isEmpty: v => v == null || (typeof v === "object" ? Object.keys(v).length === 0 : v === ""), getType: v => (v === null ? "null" : Array.isArray(v) ? "Array" : typeof v === "object" ? (v.constructor?.name ?? "Object") : typeof v),
    objectsEqual: (a, b) => JSON.stringify(a) === JSON.stringify(b), diffObject: (a, b) => b, filterObject: o => o, invertObject: o => Object.fromEntries(Object.entries(o).map(([k, v]) => [v, k])), sleep: () => Promise.resolve(), parseUuid: u => ({ uuid: u }), buildUuid: () => "", Collection,
    Color: class Color extends Number { static from(v) { return new Color(typeof v === "string" ? parseInt(v.replace("#", ""), 16) : v); } get css() { return `#${this.toString(16).padStart(6, "0")}`; } toString(b) { return b ? Number(this).toString(b) : this.css; } },
    fromUuidSync: u => registro.get(u) ?? null, logCompatibilityWarning() {}, timeSince: () => "ahora", getRoute: r => `/${String(r).replace(/^\//, "")}`, formatFileSize: n => `${n} B`, encodeURL: u => u, srcExists: async () => true };
  const documentos = { Actor, Item, ActiveEffect, ChatMessage, JournalEntry, JournalEntryPage, Combat, Combatant, User, Folder, Scene, TokenDocument, Macro, RollTable, Playlist, Cards, Adventure, Setting,
    collections: { Actors: { registerSheet: (s, c, o) => registrarHoja("Actor", s, c, o), unregisterSheet() {} }, Items: { registerSheet: (s, c, o) => registrarHoja("Item", s, c, o), unregisterSheet() {} }, Journal: { registerSheet: (s, c, o) => registrarHoja("JournalEntryPage", s, c, o), unregisterSheet() {} } } };
  const DocumentSheetConfig = { registerSheet: (d, s, c, o) => registrarHoja(d, s, c, o), unregisterSheet() {} };
  const TextEditor = { enrichHTML: async t => t ?? "", getContentLink: () => "", decodeHTML: t => t };
  TextEditor.implementation = TextEditor;
  const apps = { DocumentSheetConfig, FilePicker: class { static implementation = this; browse() {} render() {} }, ImagePopout: ApplicationV2 };
  globalThis.foundry = {
    appv1: { sheets: { ActorSheet: ActorSheetV2, ItemSheet: ItemSheetV2, JournalSheet: ItemSheetV2 }, api: { Application: ApplicationV2, FormApplication: ApplicationV2, Dialog: DialogV2 } },
    utils, abstract: { DataModel, TypeDataModel, Document }, data: { fields: campos, validators: {}, ShapeData: DataModel, PrototypeToken: DataModel },
    documents: documentos, dice: { Roll, terms: { RollTerm, DiceTerm, Die, NumericTerm, OperatorTerm }, MersenneTwister: class { random() { return 0.5; } } },
    applications: { api: { ApplicationV2, HandlebarsApplicationMixin, DialogV2, DocumentSheetV2 }, sheets: { ActorSheetV2, ItemSheetV2, journal: { JournalEntryPageHandlebarsSheet: ItemSheetV2 } },
      apps, ux: { TextEditor, DragDrop: Object.assign(class DragDrop { constructor(o) { this.options = o; } bind() { return this; } }, {}), FormDataExtended }, handlebars: { renderTemplate, loadTemplates, getTemplate }, elements: {}, instances: new Map(), ui: {}, sidebar: { tabs: {} }, hud: {}, fields: { createFormGroup: () => document.createElement("div"), createSelectInput: () => document.createElement("select") } },
    canvas: { placeables: {}, layers: {} }, helpers: { media: { ImageHelper: { createThumbnail: async () => ({}) } }, interaction: { KeyboardManager: { MODIFIER_KEYS: {} } } }, audio: { AudioHelper: { play() {} } }, CONST: {}
  };
  Object.assign(globalThis, documentos, { Hooks, Roll, Die, DiceTerm, NumericTerm, OperatorTerm, RollTerm, FormDataExtended, Handlebars, renderTemplate, loadTemplates, getTemplate, TextEditor, DocumentSheetConfig, Collection, fromUuidSync: u => registro.get(u) ?? null, fromUuid: async u => registro.get(u) ?? null,
    mergeObject, getProperty, setProperty, duplicate: utils.duplicate, randomID, isNewerVersion, Dialog: DialogV2, FormApplication: ApplicationV2, Application: ApplicationV2, Actors: documentos.collections.Actors, Items: documentos.collections.Items, ActorSheet: ActorSheetV2, ItemSheet: ItemSheetV2,
    AudioHelper: foundry.audio.AudioHelper, FilePicker: apps.FilePicker, Token: class {}, canvas: { ready: false, tokens: { placeables: [], controlled: [] }, scene: null, grid: { size: 100 } } });
  globalThis.CONST = { DOCUMENT_OWNERSHIP_LEVELS: { NONE: 0, LIMITED: 1, OBSERVER: 2, OWNER: 3, INHERIT: -1 }, CHAT_MESSAGE_STYLES: { OTHER: 0, OOC: 1, IC: 2, EMOTE: 3 }, CHAT_MESSAGE_TYPES: { OTHER: 0 }, DICE_ROLL_MODES: { PUBLIC: "publicroll", PRIVATE: "gmroll", BLIND: "blindroll", SELF: "selfroll" },
    ACTIVE_EFFECT_MODES: { CUSTOM: 0, MULTIPLY: 1, ADD: 2, DOWNGRADE: 3, UPGRADE: 4, OVERRIDE: 5 }, TOKEN_DISPLAY_MODES: { NONE: 0, CONTROL: 10, OWNER_HOVER: 20, HOVER: 30, OWNER: 40, ALWAYS: 50 }, TOKEN_DISPOSITIONS: { SECRET: -2, HOSTILE: -1, NEUTRAL: 0, FRIENDLY: 1 },
    KEYBINDING_PRECEDENCE: { PRIORITY: 0, NORMAL: 1, DEFERRED: 2 }, USER_ROLES: { NONE: 0, PLAYER: 1, TRUSTED: 2, ASSISTANT: 3, GAMEMASTER: 4 }, SETTING_SCOPES: { CLIENT: "client", WORLD: "world", USER: "user" }, GRID_TYPES: { SQUARE: 1, GRIDLESS: 0 }, TEXT_ANCHOR_POINTS: {} };
  globalThis.foundry.CONST = globalThis.CONST;
  for (const c of Object.values(foundry.applications.ux)) if (typeof c === "function" || typeof c === "object") c.implementation ??= c;
  globalThis.CONFIG = {
    Actor: { dataModels: {}, documentClass: Actor, typeLabels: {}, trackableAttributes: {}, sheetClasses: {} }, Item: { dataModels: {}, documentClass: Item, typeLabels: {}, sheetClasses: {} },
    ActiveEffect: { documentClass: ActiveEffect, legacyTransferral: false, dataModels: {} }, ChatMessage: { documentClass: ChatMessage, template: "", dataModels: {} }, JournalEntryPage: { documentClass: JournalEntryPage, dataModels: {} }, JournalEntry: { documentClass: JournalEntry },
    Combat: { documentClass: Combat, initiative: { formula: "1d20" } }, Combatant: { documentClass: Combatant }, Token: { documentClass: TokenDocument, hudClass: class {}, objectClass: class {}, rulerClass: class {} }, Scene: { documentClass: Scene }, User: { documentClass: User }, Macro: { documentClass: Macro }, RollTable: { documentClass: RollTable },
    Dice: { rollModes: { publicroll: "Tirada pública", gmroll: "Privada del DJ", blindroll: "A ciegas", selfroll: "Solo para mí" }, terms: { d: Die }, rolls: [Roll], fulfillment: { methods: {} }, randomUniform: () => 0.5 },
    statusEffects: [], specialStatusEffects: {}, fontDefinitions: {}, sounds: { dice: "" }, ui: {}, Canvas: { layers: {} }, queries: {}, time: {}, TextEditor: { enrichers: [] }, controlIcons: {}, MeasuredTemplate: { defaults: {}, documentClass: doc("MeasuredTemplate") }, Region: { documentClass: doc("Region") }, Wall: {}, Tile: {}
  };
  const usuario = new User({ _id: "director", name: "Director", role: 4 });
  Object.assign(usuario, { isGM: true, active: true, role: 4, character: null, targets: new Set(), color: { css: "#ff6400" }, can: () => true, hasRole: () => true, hasPermission: () => true });
  globalThis.game = {
    system: tipo === "system" ? { id: manifiesto.id, title: manifiesto.title, version: manifiesto.version, documentTypes: manifiesto.documentTypes ?? {}, ...manifiesto } : { id: "generico", title: "Sistema genérico", version: "1.0.0", documentTypes: {}, flags: {} },
    modules: new Collection(), packs: new Collection(), actors: new Collection(), items: new Collection(), journal: new Collection(), scenes: new Collection(), tables: new Collection(), macros: new Collection(), messages: new Collection(), folders: new Collection(), playlists: new Collection(),
    combats: new Collection(), combat: null, user: usuario, users: new Collection([[usuario.id, usuario]]), userId: usuario.id, ready: false, release: { generation: 13, version: "13.351" }, version: "13.351", world: { id: "capturas", title: "Capturas" },
    i18n: { lang: idioma, translations: traducciones, localize: traducir, has: k => getProperty(traducciones, k) !== undefined, format: (k, d = {}) => traducir(k).replace(/\{(\w+)\}/g, (_, x) => d[x] ?? ""), sortObjects: (o, a) => o.sort((x, y) => String(getProperty(x, a)).localeCompare(String(getProperty(y, a)))), getListFormatter: () => ({ format: l => l.join(", ") }) },
    settings: {
      register(s, k, d) { ajustes.set(`${s}.${k}`, d); }, registerMenu() {},
      get(s, k) { const id = `${s}.${k}`; if (valoresAjustes.has(id)) return valoresAjustes.get(id); const d = ajustes.get(id); return typeof d?.default === "function" ? d.default() : deepClone(d?.default); },
      async set(s, k, v) { valoresAjustes.set(`${s}.${k}`, v); return v; }, settings: ajustes, storage: new Map()
    },
    keybindings: { register() {}, get: () => [] }, socket: { on() {}, emit() {} }, time: { worldTime: 0, advance() {} }, paused: false,
    audio: { play() {} }, tooltip: { activate() {}, deactivate() {} }, clipboard: { copyPlainText() {} }, issues: {}, video: {}, view: "game",
    canvas: globalThis.canvas, togglePause() {}, getPackageScopes: () => []
  };
  if (tipo === "module") game.modules.set(manifiesto.id, { ...manifiesto, active: true, api: undefined });
  globalThis.ui = { notifications: { info() {}, warn() {}, error() {}, notify() {} }, chat: { scrollBottom() {} }, sidebar: {}, windows: {}, combat: null, controls: { controls: [] }, hotbar: {}, players: {}, nav: {}, activeWindow: null };
  Object.assign(foundry.ui ??= {}, globalThis.ui);
  return { manifiesto, tipo };
}

// Compendios del manifiesto, leídos de su carpeta de origen (packs-src/<nombre>, packs/_source/<nombre>, src/packs/<nombre>…).
function cargarCompendios(raiz, manifiesto) {
  for (const m of manifiesto.packs ?? []) {
    const candidatas = [`packs-src/${m.name}`, `packs/_source/${m.name}`, `packs/src/${m.name}`, `src/packs/${m.name}`, `packs-source/${m.name}`, `${m.path ?? ""}/_source`, `${m.path ?? ""}-src`].map(c => path.join(raiz, c));
    const dir = candidatas.find(c => fs.existsSync(c) && fs.statSync(c).isDirectory());
    const docs = []; const recorrer = x => { for (const f of fs.readdirSync(x, { withFileTypes: true })) { if (f.isDirectory()) recorrer(path.join(x, f.name)); else if (/\.(json|ya?ml)$/.test(f.name) && f.name.endsWith(".json")) try { docs.push(JSON.parse(fs.readFileSync(path.join(x, f.name), "utf8"))); } catch { /* */ } } };
    if (dir) recorrer(dir);
    const coleccion = `${manifiesto.id}.${m.name}`, tipoDoc = m.type ?? m.entity;
    const metadata = { ...m, id: coleccion, packageName: manifiesto.id, packageType: fs.existsSync(path.join(raiz, "system.json")) ? "system" : "module", type: tipoDoc, label: traducir(m.label ?? m.name) };
    const pack = {
      metadata, collection: coleccion, documentName: tipoDoc, title: metadata.label, locked: true, visible: true, folders: new Collection(), _docs: docs,
      index: new Collection(docs.map(d => [d._id, { ...d, uuid: `Compendium.${coleccion}.${tipoDoc}.${d._id}` }])),
      async getIndex() { return this.index; },
      async getDocuments(q = {}) { return docs.filter(d => Object.entries(q).every(([k, v]) => getProperty(d, k) === v)).map(d => new (CONFIG[tipoDoc]?.documentClass ?? globalThis[tipoDoc])(deepClone(d), { pack: coleccion })); },
      async getDocument(id) { const d = docs.find(x => x._id === id); return d ? new (CONFIG[tipoDoc]?.documentClass ?? globalThis[tipoDoc])(deepClone(d), { pack: coleccion }) : null; },
      get contents() { return docs; }, getUuid: id => `Compendium.${coleccion}.${tipoDoc}.${id}`, configure() {}, render() {}, apps: []
    };
    game.packs.set(coleccion, pack);
  }
}

/**
 * Carga el sistema o módulo, lanza init/setup/ready y aplica los ajustes indicados.
 * @returns {Promise<{manifiesto, crear, hoja, pintar, avisos, leerCarpeta}>}
 */
export async function cargarPaquete({ raiz, idioma = "es", ajustesIniciales = {}, antes } = {}) {
  const { manifiesto } = instalarGlobales({ raiz, idioma });
  await antes?.();
  // Los ajustes se fijan antes de init: algunos sistemas eligen juego o tema al registrar.
  for (const [k, v] of Object.entries(ajustesIniciales)) valoresAjustes.set(k.includes(".") ? k : `${manifiesto.id}.${k}`, v);
  cargarCompendios(raiz, manifiesto);
  // fetch de archivos del propio paquete (traducciones extra, datos JSON…) se lee del disco.
  const fetchOriginal = globalThis.fetch;
  globalThis.fetch = async (url, op) => {
    const u = String(url?.url ?? url).replace(/^\//, "");
    if (u.startsWith(PREFIJO) || !/^[a-z]+:/i.test(u)) { const f = resolverRuta(u.split("?")[0]); return fs.existsSync(f) ? new Response(fs.readFileSync(f), { status: 200 }) : new Response("", { status: 404 }); }
    return fetchOriginal ? fetchOriginal(url, op) : new Response("", { status: 404 });
  };
  for (const e of manifiesto.esmodules ?? []) await import(path.join(raiz, e));
  Hooks.callAll("init");
  Hooks.callAll("i18nInit"); Hooks.callAll("setup");
  game.ready = true;
  Hooks.callAll("ready");
  return {
    manifiesto, avisos, registro,
    ajuste: (k, v) => valoresAjustes.set(k.includes(".") ? k : `${manifiesto.id}.${k}`, v),
    /** Crea un documento con la clase del sistema. */
    crear: async (tipoDoc, datos, op) => {
      const C = CONFIG[tipoDoc]?.documentClass ?? globalThis[tipoDoc]; const d = new C(deepClone(datos), op);
      // Lo que Foundry hace al crear: _preCreate y los hooks preCreate (iconos por defecto, valores iniciales…).
      const antesDeCrear = async x => { try { await x._preCreate?.(x._source, {}, game.user); } catch (e) { avisos.push(`_preCreate: ${e.message}`); } Hooks.call(`preCreate${x.documentName}`, x, x._source, {}, game.userId); };
      await antesDeCrear(d); for (const i of d.items ?? []) await antesDeCrear(i);
      d.prepareData();
      (tipoDoc === "Actor" ? game.actors : tipoDoc === "Item" ? game.items : new Collection()).set(d.id, d);
      for (const x of [...(d.items ?? []), d]) { try { await x._onCreate?.(x._source, {}, game.userId); } catch { /* */ } }
      return d;
    },
    /** Pinta la hoja del documento y devuelve su HTML. */
    async pintar(documento, { pestana, grupo = "primary", clase, ancho, alto, preparar } = {}) {
      const h = clase ? new clase({ document: documento }) : crearHoja(documento);
      if (!h) throw new Error(`No hay hoja para ${documento.documentName} ${documento.type}`);
      if (pestana) h.tabGroups[grupo] = pestana;
      await preparar?.(h);
      await h.render({ force: true });
      if (pestana) for (const el of h.element.querySelectorAll(`[data-group="${grupo}"]`)) el.classList.toggle("active", el.dataset.tab === pestana);
      if (ancho ?? h.options.position?.width) h.element.style.width = `${ancho ?? h.options.position.width}px`;
      const altura = alto ?? h.options.position?.height;
      if (typeof altura === "number") h.element.style.height = `${altura}px`;
      const html = h.element.outerHTML; h.element.remove(); return html;
    },
    /** Pinta una aplicación cualquiera (diálogos, paneles…). */
    async pintarApp(app, { ancho, alto } = {}) { await app.render({ force: true }); if (ancho ?? app.options.position?.width) app.element.style.width = `${ancho ?? app.options.position.width}px`; const altura = alto ?? app.position?.height ?? app.options.position?.height; if (typeof altura === "number") app.element.style.height = `${altura}px`; const html = app.element.outerHTML; app.element.remove(); return html; },
    /** Lee los JSON de una carpeta de compendio de origen. */
    leerCarpeta: carpeta => { const d = path.join(raiz, carpeta); const r = []; const recorrer = x => { for (const f of fs.readdirSync(x, { withFileTypes: true })) { if (f.isDirectory()) recorrer(path.join(x, f.name)); else if (f.name.endsWith(".json")) try { r.push(JSON.parse(fs.readFileSync(path.join(x, f.name), "utf8"))); } catch { /* */ } } }; if (fs.existsSync(d)) recorrer(d); return r; },
    /**
     * Para paquetes que generan sus compendios desde código (tools/build_packs.mjs…): ejecuta una
     * copia del script que, en lugar de compilar a LevelDB, deja los JSON en una carpeta temporal.
     * No toca packs/. Devuelve { compendio: [documentos] }.
     */
    fuentesDeScript(rel) {
      const script = path.join(raiz, rel), copia = path.join(path.dirname(script), `.capturas-${path.basename(script)}`);
      const salida = fs.mkdtempSync(path.join(os.tmpdir(), "capturas-"));
      const codigo = fs.readFileSync(script, "utf8")
        .replace(/import\s*\{\s*compilePack\s*\}\s*from\s*["']@foundryvtt\/foundryvtt-cli["'];?/, `const compilePack = async (dir, dest) => (await import("node:fs")).cpSync(dir, (await import("node:path")).join(${JSON.stringify(salida)}, (await import("node:path")).basename(dest)), { recursive: true });`)
        .replace(/fs\.rmSync\(`\$\{(root|raiz)\}\/packs`[^)]*\);?/g, "");
      fs.writeFileSync(copia, codigo);
      try { execFileSync(process.execPath, [copia], { cwd: raiz, stdio: "ignore", env: { ...process.env, NODE_PATH: [process.env.NODE_MODULES, path.join(raiz, "node_modules")].filter(Boolean).join(path.delimiter) } }); }
      finally { fs.rmSync(copia, { force: true }); }
      const r = {};
      for (const c of fs.readdirSync(salida)) r[c] = fs.readdirSync(path.join(salida, c)).filter(f => f.endsWith(".json")).map(f => JSON.parse(fs.readFileSync(path.join(salida, c, f), "utf8")));
      fs.rmSync(salida, { recursive: true, force: true });
      return r;
    },
    prefijo: PREFIJO,
    /** Diálogos y mensajes de chat que ha creado el paquete (se vacían con limpiar()). */
    capturas,
    limpiar() { capturas.dialogos.length = 0; capturas.mensajes.length = 0; capturas.respuesta = null; },
    /** Resultados que darán los próximos dados, en orden. */
    fijarDados: (...v) => { colaDados.push(...v.flat()); },
    /** Qué responder a los diálogos: fn(dialogo, opciones) → valor (undefined = botón por defecto). */
    responder: fn => { capturas.respuesta = fn; },
    /** Marca un actor como objetivo del usuario. */
    apuntar(...actores) { game.user.targets = new Set(actores.map(a => ({ id: a.id, actor: a, document: { actor: a, uuid: a.uuid, name: a.name, texture: { src: a.img } }, name: a.name }))); game.user.targets.first = function () { return [...this][0]; }; },
    /** Pinta una columna de chat con los mensajes indicados (todos los capturados si no se pasan). */
    async pintarChat(mensajes = capturas.mensajes, { ancho = 320, clases = "" } = {}) {
      const ol = document.createElement("ol"); ol.className = "chat-log plain";
      for (const m of mensajes) ol.append(await m.renderHTML());
      const html = `<section id="chat" class="tab sidebar-tab chat-sidebar active ${clases}" style="width:${ancho}px"><div id="chat-log-wrap">${ol.outerHTML}</div></section>`;
      return html;
    }
  };
}
