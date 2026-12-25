/**
 * Soporte, más sistemas y apoyo al proyecto (elfonochasis).
 *
 * Añade dentro de Foundry:
 *  - Un botón «Soporte y otros sistemas» en la configuración del paquete
 *    (Configurar ajustes → este sistema o módulo).
 *  - Una sección «Soporte y comunidad» en la pestaña de ajustes de la barra lateral,
 *    compartida por todos los paquetes del autor que estén activos.
 *
 * La ventana tiene tres apartados:
 *  - Informar de un error: incidencia en GitHub o correo con un diagnóstico ya
 *    rellenado (versiones, módulos activos y últimos errores de la consola), que
 *    también se puede copiar.
 *  - Más sistemas y módulos: el catálogo del recopilatorio (catalogo.json), con lo que
 *    ya está en uso marcado, aviso de versión nueva y el manifiesto para copiar.
 *  - Apoya el proyecto: enlace a Ko-fi.
 *
 * Este archivo es igual en todos los sistemas y módulos de elfonochasis; sólo cambia
 * la llamada a registrarSoporte() desde el punto de entrada de cada paquete.
 */

const CORREO = ["elfonochasis", "gmail.com"].join("@");
const RECOPILATORIO = "https://github.com/elfonochasis/recopilatorio_foundryvtt";
const CATALOGO = "https://raw.githubusercontent.com/elfonochasis/recopilatorio_foundryvtt/main/catalogo.json";
const KOFI = "https://ko-fi.com/elfonochasis";
const SECCION = "elfonochasis-soporte";
const MAX_ERRORES = 8;
const MAX_URL = 7500;

const TEXTOS = {
  es: {
    menuNombre: "Soporte y otros sistemas",
    menuBoton: "Abrir",
    menuAyuda: "Informa de un error, descubre el resto de sistemas y módulos del autor o apoya el proyecto en Ko-fi.",
    titulo: "Soporte y otros sistemas",
    seccion: "Soporte y comunidad",
    informar: "Informar de un error",
    instalada: "versión instalada",
    nueva: "Hay una versión nueva: {v}. Actualízala desde la pantalla de configuración de Foundry.",
    alDia: "Tienes la última versión.",
    errorTexto: "Cuenta qué hacías, qué esperabas que pasara y qué pasó. El diagnóstico se añade solo.",
    queSeEnvia: "Qué se envía",
    copiadoCorto: "Copiado",
    issue: "Abrir una incidencia en GitHub",
    verIssues: "Ver incidencias abiertas",
    correo: "Enviar por correo",
    copiar: "Copiar diagnóstico",
    errorAyuda: "La incidencia necesita una cuenta de GitHub y permite seguir su estado. Si no tienes cuenta, escribe a",
    erroresRecientes: "Errores recientes en la consola: {n}",
    sinErrores: "No se han registrado errores en la consola en esta sesión.",
    otrosTitulo: "Más sistemas y módulos",
    otrosCorto: "Más sistemas",
    apoyoCorto: "Apoyar",
    errorCorto: "Informar",
    otrosTexto: "Para instalar uno, copia su manifiesto y pégalo en Configuración → Instalar sistema (o módulo).",
    cargando: "Cargando el catálogo…",
    sinCatalogo: "No se ha podido cargar el catálogo. Puedes verlo en el recopilatorio.",
    verRecopilatorio: "Ver el recopilatorio completo",
    enUso: "En uso",
    instalado: "Instalado",
    sistema: "Sistema",
    modulo: "Módulo",
    herramienta: "Herramienta",
    ultima: "Última versión {v}",
    copiarManifiesto: "Copiar manifiesto",
    ver: "Ver",
    descargar: "Descargar",
    apoyoTexto: "Todo esto se hace en ratos libres y es gratis. Si te resulta útil y quieres invitarme a un café, puedes hacerlo en Ko-fi.",
    kofi: "Invítame a un café en Ko-fi",
    repo: "Repositorio",
    plantilla: "**Describe el error**\n\n\n**Pasos para reproducirlo**\n1. \n2. \n\n**Qué esperabas que pasara**\n\n\n**Diagnóstico**\n",
    modulosActivos: "Módulos activos",
    modulosOmitidos: "(lista omitida por longitud: pega aquí el diagnóstico copiado)",
    navegador: "Navegador"
  },
  en: {
    menuNombre: "Support and other systems",
    menuBoton: "Open",
    menuAyuda: "Report a bug, discover the author's other systems and modules or support the project on Ko-fi.",
    titulo: "Support and other systems",
    seccion: "Support and community",
    informar: "Report a bug",
    instalada: "installed version",
    nueva: "A new version is available: {v}. Update it from Foundry's setup screen.",
    alDia: "You have the latest version.",
    errorTexto: "Say what you were doing, what you expected and what happened. The diagnostic is added automatically.",
    queSeEnvia: "What is sent",
    copiadoCorto: "Copied",
    issue: "Open an issue on GitHub",
    verIssues: "See open issues",
    correo: "Send by email",
    copiar: "Copy diagnostic",
    errorAyuda: "Issues require a GitHub account and let you follow their progress. If you don't have one, write to",
    erroresRecientes: "Recent console errors: {n}",
    sinErrores: "No console errors have been recorded in this session.",
    otrosTitulo: "More systems and modules",
    otrosCorto: "More systems",
    apoyoCorto: "Support",
    errorCorto: "Report",
    otrosTexto: "To install one, copy its manifest and paste it in Setup → Install System (or Module).",
    cargando: "Loading the catalogue…",
    sinCatalogo: "The catalogue could not be loaded. You can see it in the collection.",
    verRecopilatorio: "See the full collection",
    enUso: "In use",
    instalado: "Installed",
    sistema: "System",
    modulo: "Module",
    herramienta: "Tool",
    ultima: "Latest version {v}",
    copiarManifiesto: "Copy manifest",
    ver: "View",
    descargar: "Download",
    apoyoTexto: "All of this is made in spare time and is free. If you find it useful and want to buy me a coffee, you can do so on Ko-fi.",
    kofi: "Buy me a coffee on Ko-fi",
    repo: "Repository",
    plantilla: "**Describe the bug**\n\n\n**Steps to reproduce**\n1. \n2. \n\n**Expected behaviour**\n\n\n**Diagnostic**\n",
    modulosActivos: "Active modules",
    modulosOmitidos: "(list omitted for length: paste the copied diagnostic here)",
    navegador: "Browser"
  }
};

const idioma = () => {
  const lang = game.i18n?.lang ?? "es";
  return TEXTOS[lang] ? lang : (lang === "ca" ? "es" : "en");
};

const t = (clave, datos = {}) => TEXTOS[idioma()][clave].replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");

const escapar = texto => String(texto ?? "").replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
));

const urlSegura = url => (typeof url === "string" && url.startsWith("https://") ? url : null);

const abrir = url => window.open(url, "_blank", "noopener");

const esMasNueva = (a, b) => {
  if (!a || !b) return false;
  try {
    return foundry.utils.isNewerVersion(String(a), String(b));
  } catch {
    return false;
  }
};

async function copiar(texto, boton) {
  if (game.clipboard?.copyPlainText) await game.clipboard.copyPlainText(texto);
  else await navigator.clipboard?.writeText(texto);
  if (!boton || boton.dataset.copiado) return;
  // El aviso aparece en el propio botón, que conserva su ancho para no mover a sus vecinos.
  const original = boton.innerHTML;
  boton.style.minWidth = `${boton.offsetWidth}px`;
  boton.dataset.copiado = "1";
  boton.innerHTML = `<i class="fa-solid fa-check"></i> ${escapar(t("copiadoCorto"))}`;
  setTimeout(() => {
    boton.innerHTML = original;
    delete boton.dataset.copiado;
    boton.style.minWidth = "";
  }, 1500);
}

// Registro compartido de errores de la consola (uno para todos los paquetes del autor).
function registroErrores() {
  const clave = "__elfonochasisErrores";
  if (globalThis[clave]) return globalThis[clave];
  const lista = [];
  globalThis[clave] = lista;
  const guardar = (mensaje, origen) => {
    const linea = `${String(mensaje ?? "").slice(0, 300)}${origen ? ` (${origen})` : ""}`;
    if (lista.at(-1) === linea) return;
    lista.push(linea);
    if (lista.length > MAX_ERRORES) lista.shift();
  };
  const ruta = texto => String(texto ?? "").replace(/^.*?\/(systems|modules)\//, "$1/");
  const w = globalThis.window;
  if (!w?.addEventListener) return lista; // fuera del navegador (pruebas)
  w.addEventListener("error", ev => {
    guardar(ev.message ?? ev.error?.message, ev.filename ? `${ruta(ev.filename)}:${ev.lineno}` : "");
  });
  w.addEventListener("unhandledrejection", ev => {
    const r = ev.reason;
    const pila = typeof r?.stack === "string" ? r.stack.split("\n").find(l => /\/(systems|modules)\//.test(l)) : "";
    guardar(r?.message ?? r, pila ? ruta(pila.trim()) : "");
  });
  return lista;
}

// Catálogo del recopilatorio, leído una vez por sesión (se reintenta si falla).
let catalogoPromesa = null;
function leerCatalogo() {
  if (!catalogoPromesa) {
    const control = new AbortController();
    const espera = setTimeout(() => control.abort(), 8000);
    catalogoPromesa = fetch(CATALOGO, { signal: control.signal, cache: "no-cache" })
      .then(res => (res.ok ? res.json() : null))
      .then(datos => (Array.isArray(datos?.paquetes) ? datos : null))
      .catch(() => null)
      .finally(() => clearTimeout(espera));
    catalogoPromesa.then(datos => { if (!datos) catalogoPromesa = null; });
  }
  return catalogoPromesa;
}

/**
 * @param {object} config
 * @param {string} config.id       ID del sistema o módulo.
 * @param {"system"|"module"} config.tipo
 * @param {string} config.titulo   Nombre visible del paquete.
 * @param {string} config.repo     URL del repositorio en GitHub.
 */
export function registrarSoporte({ id, tipo, titulo, repo }) {
  const paquete = () => (tipo === "module" ? game.modules.get(id) : game.system);
  const version = () => paquete()?.version ?? "?";

  const diagnostico = ({ conModulos = true } = {}) => {
    const lineas = [
      `- ${titulo}: ${version()}`,
      `- Foundry VTT: ${game.version ?? game.release?.version ?? "?"}`
    ];
    if (tipo === "module") lineas.push(`- ${game.system?.title ?? game.system?.id}: ${game.system?.version}`);
    lineas.push(`- ${t("navegador")}: ${navigator.userAgent}`);
    if (conModulos) {
      const activos = Array.from(game.modules?.values?.() ?? []).filter(m => m.active).map(m => `${m.id} ${m.version ?? ""}`.trim());
      lineas.push(`- ${t("modulosActivos")} (${activos.length}): ${activos.join(", ") || "—"}`);
    } else {
      lineas.push(`- ${t("modulosActivos")}: ${t("modulosOmitidos")}`);
    }
    const errores = registroErrores();
    if (errores.length) lineas.push("", t("erroresRecientes", { n: errores.length }), "```", ...errores, "```");
    return lineas.join("\n");
  };

  const urlIssue = () => {
    const base = `${repo}/issues/new?title=${encodeURIComponent(`[v${version()}] `)}&body=`;
    let url = base + encodeURIComponent(`${t("plantilla")}${diagnostico()}\n`);
    if (url.length > MAX_URL) url = base + encodeURIComponent(`${t("plantilla")}${diagnostico({ conModulos: false })}\n`);
    // Si aún es demasiado larga, se corta sin dejar una secuencia %XX a medias.
    return url.length > MAX_URL ? url.slice(0, MAX_URL).replace(/%[0-9A-F]?$/i, "") : url;
  };

  const urlCorreo = () => {
    const asunto = encodeURIComponent(`[${titulo} v${version()}] `);
    const cuerpo = encodeURIComponent(`${t("plantilla").replace(/\*\*/g, "")}${diagnostico()}\n`);
    return `mailto:${CORREO}?subject=${asunto}&body=${cuerpo}`;
  };

  const tarjeta = p => {
    const manifiesto = urlSegura(p.manifiesto);
    const enlace = urlSegura(p.repo);
    const esEste = p.id === id;
    const enUso = esEste || (p.tipo === "system" ? game.system?.id === p.id : Boolean(game.modules?.get(p.id)?.active));
    const instalado = !enUso && p.tipo === "module" && Boolean(game.modules?.has(p.id));
    const tipoTexto = { system: t("sistema"), module: t("modulo"), herramienta: t("herramienta") }[p.tipo] ?? "";
    const etiquetas = [
      `<span class="${SECCION}__etiqueta">${escapar(tipoTexto)}</span>`,
      enUso ? `<span class="${SECCION}__etiqueta ${SECCION}__etiqueta--uso">${escapar(t("enUso"))}</span>` : "",
      instalado ? `<span class="${SECCION}__etiqueta ${SECCION}__etiqueta--uso">${escapar(t("instalado"))}</span>` : "",
      p.version ? `<span class="${SECCION}__etiqueta">${escapar(t("ultima", { v: p.version }))}</span>` : ""
    ].join("");
    const resumen = idioma() === "es" ? p.resumen : (p.resumen_en ?? p.resumen);
    const esHerramienta = p.tipo === "herramienta";
    const botones = [
      manifiesto && !esEste
        ? `<button type="button" data-action="manifiesto" data-url="${escapar(manifiesto)}" data-titulo="${escapar(p.titulo)}"><i class="fa-solid fa-copy"></i> ${escapar(t("copiarManifiesto"))}</button>`
        : "",
      enlace
        ? `<button type="button" data-action="enlace" data-url="${escapar(esHerramienta ? `${enlace}/releases/latest` : enlace)}"><i class="fa-solid ${esHerramienta ? "fa-download" : "fa-arrow-up-right-from-square"}"></i> ${escapar(esHerramienta ? t("descargar") : t("ver"))}</button>`
        : ""
    ].join("");
    return `
      <li class="${SECCION}__tarjeta${enUso ? ` ${SECCION}__tarjeta--uso` : ""}">
        <div class="${SECCION}__cabecera"><strong>${escapar(p.titulo)}</strong>${etiquetas}</div>
        <p>${escapar(resumen)}</p>
        <div class="${SECCION}__botones">${botones}</div>
      </li>`;
  };

  class SoporteApp extends foundry.applications.api.ApplicationV2 {
    constructor(options = {}) {
      super(options);
      this.pestana = options.pestana ?? "error";
    }

    static DEFAULT_OPTIONS = {
      classes: [SECCION],
      tag: "div",
      window: { title: "Soporte", icon: "fa-solid fa-life-ring", resizable: true },
      position: { width: 520, height: "auto" },
      actions: {
        issue: () => abrir(urlIssue()),
        verIssues: () => abrir(`${repo}/issues`),
        correo: () => abrir(urlCorreo()),
        copiar: (_ev, boton) => copiar(`${titulo} v${version()}\n${diagnostico()}`, boton),
        pestana: function (_ev, boton) { this.mostrar(boton.dataset.pestana); },
        recopilatorio: () => abrir(RECOPILATORIO),
        kofi: () => abrir(KOFI),
        enlace: (_ev, boton) => {
          const url = urlSegura(boton.dataset.url);
          if (url) abrir(url);
        },
        manifiesto: async (_ev, boton) => {
          const url = urlSegura(boton.dataset.url);
          if (!url) return;
          await copiar(url, boton);
        }
      }
    };

    get title() {
      return `${t("titulo")} · ${titulo}`;
    }

    async _renderHTML() {
      const errores = registroErrores();
      const pestana = (clave, icono, texto) =>
        `<button type="button" role="tab" data-action="pestana" data-pestana="${clave}"><i class="fa-solid ${icono}"></i> ${escapar(texto)}</button>`;
      return `
        <header class="${SECCION}__estado">
          <span><strong>${escapar(titulo)}</strong> · ${escapar(t("instalada"))} v${escapar(version())}</span>
          <span class="${SECCION}__aviso" data-aviso></span>
        </header>
        <nav class="${SECCION}__pestanas" role="tablist">
          ${pestana("error", "fa-bug", t("errorCorto"))}
          ${pestana("otros", "fa-dice-d20", t("otrosCorto"))}
          ${pestana("apoyo", "fa-mug-hot", t("apoyoCorto"))}
        </nav>
        <section class="${SECCION}__bloque" role="tabpanel" data-seccion="error">
          <p>${escapar(t("errorTexto"))}</p>
          <button type="button" class="${SECCION}__principal" data-action="issue"><i class="fa-brands fa-github"></i> ${escapar(t("issue"))}</button>
          <div class="${SECCION}__botones">
            <button type="button" data-action="verIssues"><i class="fa-solid fa-list"></i> ${escapar(t("verIssues"))}</button>
            <button type="button" data-action="copiar"><i class="fa-solid fa-clipboard"></i> ${escapar(t("copiar"))}</button>
            <button type="button" data-action="correo"><i class="fa-solid fa-envelope"></i> ${escapar(t("correo"))}</button>
          </div>
          <details class="${SECCION}__detalle">
            <summary>${escapar(t("queSeEnvia"))} · ${escapar(errores.length ? t("erroresRecientes", { n: errores.length }) : t("sinErrores"))}</summary>
            <pre>${escapar(diagnostico())}</pre>
          </details>
          <p class="${SECCION}__ayuda">${escapar(t("errorAyuda"))} <a href="mailto:${CORREO}">${CORREO}</a>.</p>
        </section>
        <section class="${SECCION}__bloque" role="tabpanel" data-seccion="otros">
          <p class="${SECCION}__ayuda">${escapar(t("otrosTexto"))}</p>
          <ul class="${SECCION}__catalogo" data-catalogo><li class="${SECCION}__ayuda">${escapar(t("cargando"))}</li></ul>
          <button type="button" data-action="recopilatorio"><i class="fa-solid fa-book-open"></i> ${escapar(t("verRecopilatorio"))}</button>
        </section>
        <section class="${SECCION}__bloque" role="tabpanel" data-seccion="apoyo">
          <p>${escapar(t("apoyoTexto"))}</p>
          <button type="button" class="${SECCION}__kofi" data-action="kofi"><i class="fa-solid fa-mug-hot"></i> ${escapar(t("kofi"))}</button>
        </section>
        <footer class="${SECCION}__pie">
          <a href="${escapar(repo)}" target="_blank" rel="noopener">${escapar(t("repo"))}</a> ·
          <a href="${RECOPILATORIO}" target="_blank" rel="noopener">${escapar(t("verRecopilatorio"))}</a>
        </footer>`;
    }

    mostrar(clave) {
      this.pestana = clave;
      for (const el of this.element.querySelectorAll("[data-pestana]")) {
        el.setAttribute("aria-selected", String(el.dataset.pestana === clave));
      }
      for (const el of this.element.querySelectorAll("[data-seccion]")) el.hidden = el.dataset.seccion !== clave;
    }

    _replaceHTML(resultado, contenido) {
      contenido.innerHTML = resultado;
    }

    async _onRender(context, options) {
      await super._onRender?.(context, options);
      const raiz = this.element;
      this.mostrar(this.pestana);
      const lista = raiz.querySelector("[data-catalogo]");
      const datos = await leerCatalogo();
      if (!lista?.isConnected) return;
      if (!datos) {
        lista.innerHTML = `<li class="${SECCION}__ayuda">${escapar(t("sinCatalogo"))}</li>`;
        return;
      }
      const propio = datos.paquetes.find(p => p.id === id);
      const aviso = raiz.querySelector("[data-aviso]");
      if (aviso && propio?.version) {
        const nueva = esMasNueva(propio.version, version());
        aviso.textContent = nueva ? t("nueva", { v: propio.version }) : t("alDia");
        aviso.classList.toggle(`${SECCION}__aviso--nueva`, nueva);
      }
      const orden = p => (p.tipo === "module" ? 1 : 0);
      lista.innerHTML = datos.paquetes.filter(p => p.id !== id).sort((a, b) => orden(a) - orden(b)).map(tarjeta).join("");
    }
  }

  const abrirVentana = pestana => new SoporteApp({ pestana }).render({ force: true });

  Hooks.once("init", () => {
    insertarEstilos();
    registroErrores();
    game.settings.registerMenu(id, "soporte", {
      name: t("menuNombre"),
      label: t("menuBoton"),
      hint: t("menuAyuda"),
      icon: "fa-solid fa-life-ring",
      type: SoporteApp,
      restricted: false
    });
  });

  // Sección compartida en la pestaña de ajustes: si hay varios paquetes del autor
  // activos (por ejemplo, un sistema y Adventure Forge), cada uno añade su botón
  // de errores y los botones comunes aparecen una sola vez.
  Hooks.on("renderSettings", (_app, html) => {
    const raiz = html instanceof HTMLElement ? html : html?.[0];
    if (!raiz) return;
    const doc = raiz.ownerDocument ?? globalThis.document; // v14: la barra lateral puede estar en otra ventana
    insertarEstilos(doc);

    let seccion = raiz.querySelector(`section.${SECCION}`);
    if (!seccion) {
      seccion = doc.createElement("section");
      seccion.className = `${SECCION} flexcol`;
      seccion.innerHTML = `<h4 class="divider">${escapar(t("seccion"))}</h4>`;
      const documentacion = raiz.querySelector("section.documentation");
      if (documentacion) documentacion.before(seccion);
      else raiz.append(seccion);
    }

    const crearBoton = (marca, contenido, alPulsar, clase = "") => {
      const boton = doc.createElement("button");
      boton.type = "button";
      boton.dataset[marca] = marca === "paquete" ? id : "";
      if (clase) boton.className = clase;
      boton.innerHTML = contenido;
      boton.addEventListener("click", alPulsar);
      return boton;
    };

    if (!seccion.querySelector(`[data-paquete="${id}"]`)) {
      const boton = crearBoton("paquete",
        `<i class="fa-solid fa-bug"></i> ${escapar(t("informar"))}: ${escapar(titulo)}`,
        () => abrirVentana("error"));
      const primerComun = seccion.querySelector("[data-recopilatorio], [data-kofi]");
      if (primerComun) primerComun.before(boton);
      else seccion.append(boton);
    }

    if (!seccion.querySelector("[data-recopilatorio]")) {
      const boton = crearBoton("recopilatorio",
        `<i class="fa-solid fa-dice-d20"></i> ${escapar(t("otrosTitulo"))}`,
        () => abrirVentana("otros"));
      const kofi = seccion.querySelector("[data-kofi]");
      if (kofi) kofi.before(boton);
      else seccion.append(boton);
    }

    if (!seccion.querySelector("[data-kofi]")) {
      seccion.append(crearBoton("kofi",
        `<i class="fa-solid fa-mug-hot"></i> ${escapar(t("kofi"))}`,
        () => abrir(KOFI), `${SECCION}__kofi`));
    }
  });
}

function insertarEstilos(doc = globalThis.document) {
  if (!doc?.head || doc.getElementById(`${SECCION}-estilos`)) return;
  const estilo = doc.createElement("style");
  estilo.id = `${SECCION}-estilos`;
  estilo.textContent = `
    .${SECCION} .window-content { display: flex; flex-direction: column; gap: 0.75rem; max-height: 80vh; overflow-y: auto; }
    .${SECCION}__estado { display: flex; flex-direction: column; gap: 0.2rem; padding: 0.4rem 0.6rem; border-radius: 4px; background: rgba(127, 127, 127, 0.12); }
    .${SECCION}__pestanas { display: flex; gap: 0.25rem; border-bottom: 1px solid var(--color-border, rgba(127, 127, 127, 0.4)); }
    .${SECCION}__pestanas > button { flex: 1; border: none; border-bottom: 2px solid transparent; border-radius: 0; background: none; box-shadow: none; opacity: 0.7; }
    .${SECCION}__pestanas > button[aria-selected="true"] { opacity: 1; border-bottom-color: var(--color-border-highlight, #ff6400); }
    .${SECCION}__principal { font-weight: bold; }
    .${SECCION}__detalle summary { cursor: pointer; font-size: var(--font-size-12, 0.8rem); opacity: 0.8; }
    .${SECCION}__detalle pre { margin: 0.3rem 0 0; max-height: 10rem; overflow: auto; white-space: pre-wrap; word-break: break-word; font-size: var(--font-size-11, 0.7rem); }
    .${SECCION}__aviso:empty { display: none; }
    .${SECCION}__aviso { font-size: var(--font-size-12, 0.8rem); opacity: 0.85; }
    .${SECCION}__aviso--nueva { opacity: 1; font-weight: bold; color: var(--color-level-warning, #d98c00); }
    .${SECCION}__bloque { display: flex; flex-direction: column; gap: 0.4rem; }
    .${SECCION}__bloque h3 { margin: 0; border-bottom: 1px solid var(--color-border, currentColor); padding-bottom: 0.2rem; }
    .${SECCION}__bloque p { margin: 0; }
    .${SECCION}__botones { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .${SECCION}__botones > button { flex: 1 1 8rem; white-space: nowrap; }
    .${SECCION}__ayuda { font-size: var(--font-size-12, 0.8rem); opacity: 0.8; }
    .${SECCION}__catalogo { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.5rem; }
    .${SECCION}__tarjeta { display: flex; flex-direction: column; gap: 0.3rem; padding: 0.5rem 0.6rem; border: 1px solid var(--color-border, rgba(127, 127, 127, 0.4)); border-radius: 4px; }
    .${SECCION}__tarjeta--uso { border-color: var(--color-border-highlight, #ff6400); }
    .${SECCION}__tarjeta p { font-size: var(--font-size-13, 0.85rem); }
    .${SECCION}__cabecera { display: flex; flex-wrap: wrap; align-items: center; gap: 0.3rem; }
    .${SECCION}__cabecera strong { margin-right: 0.3rem; }
    .${SECCION}__etiqueta { font-size: var(--font-size-11, 0.7rem); padding: 0 0.4rem; border-radius: 999px; border: 1px solid currentColor; opacity: 0.75; white-space: nowrap; }
    .${SECCION}__etiqueta--uso { opacity: 1; background: rgba(255, 100, 0, 0.15); }
    .${SECCION}__kofi { background: #29abe0 !important; color: #fff !important; border-color: #1f8fbd !important; }
    .${SECCION}__kofi:hover { background: #1f8fbd !important; }
    .${SECCION}__pie { font-size: var(--font-size-12, 0.8rem); opacity: 0.7; text-align: right; }
    section.${SECCION} { gap: 0.25rem; }
  `;
  doc.head.append(estilo);
}
