/**
 * Soporte, más sistemas, apoyo al proyecto y aviso legal (elfonochasis).
 *
 * Añade dentro de Foundry:
 *  - Un botón «Soporte y otros sistemas» en la configuración del paquete
 *    (Configurar ajustes → este sistema o módulo).
 *  - Una sección «Soporte y comunidad» en la pestaña de ajustes de la barra lateral,
 *    compartida por todos los paquetes del autor que estén activos.
 *  - En los sistemas, un aviso al iniciar el mundo: el juego pertenece a sus autores,
 *    hacen falta los manuales y si el sistema es oficial o no.
 *
 * La ventana tiene tres apartados:
 *  - Informar de un error: se describe el problema en la propia ventana y se envía
 *    como incidencia de GitHub o por correo, con un diagnóstico ya rellenado
 *    (versiones, módulos activos y últimos errores de la consola).
 *  - Más sistemas y módulos: el catálogo del recopilatorio (catalogo.json) en tarjetas
 *    con portada, buscador y filtros por tipo y género.
 *  - Apoya el proyecto: enlace a Ko-fi.
 *
 * Este archivo es igual en todos los sistemas y módulos de elfonochasis; sólo cambia
 * la llamada a registrarSoporte() desde el punto de entrada de cada paquete.
 */

const CORREO = ["elfonochasis", "gmail.com"].join("@");
const RECOPILATORIO = "https://github.com/elfonochasis/recopilatorio_foundryvtt";
const CRUDO = "https://raw.githubusercontent.com/elfonochasis/recopilatorio_foundryvtt/main";
const CATALOGO = `${CRUDO}/catalogo.json`;
const PORTADAS = `${CRUDO}/docs/portadas`;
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
    alDia: "Al día",
    nueva: "Versión nueva: v{v}",
    nuevaAyuda: "Actualízala desde la pantalla de configuración de Foundry antes de informar del error: puede que ya esté arreglado.",
    errores: "{n} errores en la consola",
    unError: "1 error en la consola",
    sinErrores: "Sin errores en la consola",
    queHaPasado: "Qué ha pasado",
    queHaPasadoAyuda: "Qué hacías, qué esperabas que pasara y qué pasó.",
    pasos: "Cómo reproducirlo",
    pasosAyuda: "1. Abro la hoja de…\n2. Pulso…",
    enviarPor: "Enviar por",
    github: "GitHub",
    githubAyuda: "Con cuenta de GitHub. Podrás seguir la incidencia y ver la respuesta.",
    correo: "Correo",
    correoAyuda: "Sin cuenta. Se abre tu programa de correo con todo rellenado.",
    queSeEnvia: "Qué se envía además de tu texto",
    copiar: "Copiar",
    copiadoCorto: "Copiado",
    verIssues: "Ver las incidencias abiertas",
    otrosTitulo: "Más sistemas y módulos",
    otrosCorto: "Más sistemas",
    apoyoCorto: "Apoyar",
    errorCorto: "Informar",
    buscar: "Buscar por nombre o tema…",
    todo: "Todo",
    sistemas: "Sistemas",
    modulos: "Módulos",
    ocultarMios: "Ocultar los que ya tengo",
    contador: "{n} de {total}",
    sinResultados: "Nada coincide con los filtros.",
    quitarFiltros: "Quitar filtros",
    cargando: "Cargando el catálogo…",
    sinCatalogo: "No se ha podido cargar el catálogo. Puedes verlo en el recopilatorio.",
    verRecopilatorio: "Ver el recopilatorio completo",
    enUso: "En uso",
    instalado: "Instalado",
    autorizado: "Sistema oficial",
    sistema: "Sistema",
    modulo: "Módulo",
    herramienta: "Herramienta",
    copiarManifiesto: "Copiar manifiesto",
    manifiestoAyuda: "Pégalo en Configuración → Instalar sistema (o módulo).",
    ver: "Ver en GitHub",
    descargar: "Descargar",
    apoyoTexto: "Todo esto lo hago en ratos libres y es gratis. Si te resulta útil y quieres invitarme a un café, puedes hacerlo en Ko-fi.",
    kofi: "Invítame a un café en Ko-fi",
    repo: "Repositorio",
    plantillaDescribe: "Describe el error",
    plantillaPasos: "Pasos para reproducirlo",
    plantillaEsperado: "Qué esperabas que pasara",
    plantillaDiagnostico: "Diagnóstico",
    modulosActivos: "Módulos activos",
    modulosOmitidos: "(lista omitida por longitud: pega aquí el diagnóstico copiado)",
    navegador: "Navegador",
    avisoTitulo: "Antes de jugar",
    avisoNoOficial: "«{titulo}» es un sistema <strong>no oficial</strong>, hecho por un aficionado y sin relación con la editorial.",
    avisoOficial: "«{titulo}» es un sistema <strong>oficial</strong>, publicado con la autorización expresa de la editorial.",
    avisoDerechos: "El juego, sus textos, nombres e ilustraciones pertenecen a sus autores y editoriales. Este sistema no sustituye a los manuales: <strong>para jugar necesitas adquirirlos</strong>.",
    avisoApoyo: "Comprar los manuales es la mejor forma de apoyar a quienes crearon el juego.",
    noMostrar: "No volver a mostrar",
    entendido: "Entendido",
    pieNoOficial: "Sistema no oficial · hacen falta los manuales",
    pieOficial: "Sistema oficial · hacen falta los manuales",
    verAviso: "Aviso legal"
  },
  en: {
    menuNombre: "Support and other systems",
    menuBoton: "Open",
    menuAyuda: "Report a bug, discover the author's other systems and modules or support the project on Ko-fi.",
    titulo: "Support and other systems",
    seccion: "Support and community",
    informar: "Report a bug",
    alDia: "Up to date",
    nueva: "New version: v{v}",
    nuevaAyuda: "Update it from Foundry's setup screen before reporting the bug: it may already be fixed.",
    errores: "{n} console errors",
    unError: "1 console error",
    sinErrores: "No console errors",
    queHaPasado: "What happened",
    queHaPasadoAyuda: "What you were doing, what you expected and what happened.",
    pasos: "How to reproduce it",
    pasosAyuda: "1. I open the sheet of…\n2. I click…",
    enviarPor: "Send by",
    github: "GitHub",
    githubAyuda: "With a GitHub account. You can follow the issue and see the answer.",
    correo: "Email",
    correoAyuda: "No account needed. Your email program opens with everything filled in.",
    queSeEnvia: "What is sent along with your text",
    copiar: "Copy",
    copiadoCorto: "Copied",
    verIssues: "See open issues",
    otrosTitulo: "More systems and modules",
    otrosCorto: "More systems",
    apoyoCorto: "Support",
    errorCorto: "Report",
    buscar: "Search by name or theme…",
    todo: "All",
    sistemas: "Systems",
    modulos: "Modules",
    ocultarMios: "Hide the ones I have",
    contador: "{n} of {total}",
    sinResultados: "Nothing matches the filters.",
    quitarFiltros: "Clear filters",
    cargando: "Loading the catalogue…",
    sinCatalogo: "The catalogue could not be loaded. You can see it in the collection.",
    verRecopilatorio: "See the full collection",
    enUso: "In use",
    instalado: "Installed",
    autorizado: "Official system",
    sistema: "System",
    modulo: "Module",
    herramienta: "Tool",
    copiarManifiesto: "Copy manifest",
    manifiestoAyuda: "Paste it in Setup → Install System (or Module).",
    ver: "View on GitHub",
    descargar: "Download",
    apoyoTexto: "All of this is made in my spare time and is free. If you find it useful and want to buy me a coffee, you can do so on Ko-fi.",
    kofi: "Buy me a coffee on Ko-fi",
    repo: "Repository",
    plantillaDescribe: "Describe the bug",
    plantillaPasos: "Steps to reproduce",
    plantillaEsperado: "Expected behaviour",
    plantillaDiagnostico: "Diagnostic",
    modulosActivos: "Active modules",
    modulosOmitidos: "(list omitted for length: paste the copied diagnostic here)",
    navegador: "Browser",
    avisoTitulo: "Before you play",
    avisoNoOficial: "“{titulo}” is an <strong>unofficial</strong> system, made by a fan and not affiliated with the publisher.",
    avisoOficial: "“{titulo}” is an <strong>official</strong> system, published with the express permission of the publisher.",
    avisoDerechos: "The game, its texts, names and artwork belong to their authors and publishers. This system does not replace the books: <strong>you need to buy them to play</strong>.",
    avisoApoyo: "Buying the books is the best way to support the people who made the game.",
    noMostrar: "Don't show again",
    entendido: "Got it",
    pieNoOficial: "Unofficial system · the books are required",
    pieOficial: "Official system · the books are required",
    verAviso: "Legal notice"
  }
};

// Géneros de catalogo.json (campo «generos»). Uno que no esté aquí se muestra tal cual.
const GENEROS = {
  es: { "fantasia": "Fantasía", "terror": "Terror", "cifi": "Ciencia ficción", "investigacion": "Investigación", "historico": "Histórico", "belico": "Bélico", "western": "Western", "wargame": "Wargame", "humor": "Humor", "accion": "Acción", "superheroes": "Superhéroes", "herramientas": "Herramientas de mesa" },
  en: { "fantasia": "Fantasy", "terror": "Horror", "cifi": "Science fiction", "investigacion": "Investigation", "historico": "Historical", "belico": "War", "western": "Western", "wargame": "Wargame", "humor": "Humour", "accion": "Action", "superheroes": "Superheroes", "herramientas": "Table tools" }
};

const idioma = () => {
  const lang = game.i18n?.lang ?? "es";
  return TEXTOS[lang] ? lang : (lang === "ca" ? "es" : "en");
};

// Una traducción en cualquier lang/xx.json del paquete, bajo «elfonochasis-soporte», tiene prioridad sobre las de aquí.
const propia = k => (game.i18n?.has?.(`${SECCION}.${k}`, false) ? game.i18n.localize(`${SECCION}.${k}`) : null);
const t = (clave, datos = {}) => (propia(clave) ?? TEXTOS[idioma()][clave]).replace(/\{(\w+)\}/g, (_, k) => datos[k] ?? "");
const genero = clave => propia(`generos.${clave}`) ?? GENEROS[idioma()][clave] ?? clave;

const escapar = texto => String(texto ?? "").replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
));

// Para buscar sin que importen mayúsculas ni tildes.
const normalizar = texto => String(texto ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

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
 * @param {string} config.id         ID del sistema o módulo.
 * @param {"system"|"module"} config.tipo
 * @param {string} config.titulo     Nombre visible del paquete.
 * @param {string} config.repo       URL del repositorio en GitHub.
 * @param {boolean} [config.oficial] Sistema oficial, publicado con la autorización expresa de la editorial.
 */
export function registrarSoporte({ id, tipo, titulo, repo, oficial = false }) {
  const paquete = () => (tipo === "module" ? game.modules.get(id) : game.system);
  const version = () => paquete()?.version ?? "?";
  const esSistema = tipo === "system";

  const diagnostico = ({ conModulos = true } = {}) => {
    const lineas = [
      `- ${titulo}: ${version()}`,
      `- Foundry VTT: ${game.version ?? game.release?.version ?? "?"}`
    ];
    if (!esSistema) lineas.push(`- ${game.system?.title ?? game.system?.id}: ${game.system?.version}`);
    lineas.push(`- ${t("navegador")}: ${navigator.userAgent}`);
    if (conModulos) {
      const activos = Array.from(game.modules?.values?.() ?? []).filter(m => m.active).map(m => `${m.id} ${m.version ?? ""}`.trim());
      lineas.push(`- ${t("modulosActivos")} (${activos.length}): ${activos.join(", ") || "—"}`);
    } else {
      lineas.push(`- ${t("modulosActivos")}: ${t("modulosOmitidos")}`);
    }
    const errores = registroErrores();
    if (errores.length) lineas.push("", (errores.length === 1 ? t("unError") : t("errores", { n: errores.length })), "```", ...errores, "```");
    return lineas.join("\n");
  };

  // Cuerpo del informe con lo que la persona ha escrito en la ventana.
  const cuerpo = ({ descripcion = "", pasos = "" } = {}, { negrita = true, conModulos = true } = {}) => {
    const h = texto => (negrita ? `**${texto}**` : texto);
    return [
      h(t("plantillaDescribe")), descripcion.trim() || "", "",
      h(t("plantillaPasos")), pasos.trim() || "1. \n2. ", "",
      h(t("plantillaEsperado")), "", "",
      h(t("plantillaDiagnostico")), diagnostico({ conModulos }), ""
    ].join("\n");
  };

  const tituloInforme = ({ descripcion = "" } = {}) => {
    const linea = descripcion.trim().split("\n")[0].slice(0, 70);
    return `[v${version()}] ${linea}`;
  };

  const urlIssue = texto => {
    const base = `${repo}/issues/new?title=${encodeURIComponent(tituloInforme(texto))}&body=`;
    let url = base + encodeURIComponent(cuerpo(texto));
    if (url.length > MAX_URL) url = base + encodeURIComponent(cuerpo(texto, { conModulos: false }));
    // Si aún es demasiado larga, se corta sin dejar una secuencia %XX a medias.
    return url.length > MAX_URL ? url.slice(0, MAX_URL).replace(/%[0-9A-F]?$/i, "") : url;
  };

  const urlCorreo = texto => {
    const asunto = encodeURIComponent(`[${titulo}] ${tituloInforme(texto)}`);
    return `mailto:${CORREO}?subject=${asunto}&body=${encodeURIComponent(cuerpo(texto, { negrita: false }))}`;
  };

  const estaEnUso = p => p.id === id || (p.tipo === "system" ? game.system?.id === p.id : Boolean(game.modules?.get(p.id)?.active));
  const estaInstalado = p => p.tipo === "module" && Boolean(game.modules?.has(p.id));

  const tarjeta = p => {
    const manifiesto = urlSegura(p.manifiesto);
    const enlace = urlSegura(p.repo);
    const enUso = estaEnUso(p);
    const instalado = !enUso && estaInstalado(p);
    const esHerramienta = p.tipo === "herramienta";
    const tipoTexto = { system: t("sistema"), module: t("modulo"), herramienta: t("herramienta") }[p.tipo] ?? "";
    const generos = Array.isArray(p.generos) ? p.generos : [];
    const resumen = idioma() === "es" ? p.resumen : (p.resumen_en ?? p.resumen);
    const sello = enUso ? t("enUso") : (instalado ? t("instalado") : "");
    const portada = `${PORTADAS}/${encodeURIComponent(p.id)}.webp`;
    const respaldo = urlSegura(p.imagen) ?? "";
    const botones = [
      manifiesto
        ? `<button type="button" class="${SECCION}__instalar" data-action="manifiesto" data-url="${escapar(manifiesto)}" data-tooltip="${escapar(t("manifiestoAyuda"))}"><i class="fa-solid fa-copy"></i> ${escapar(t("copiarManifiesto"))}</button>`
        : "",
      enlace
        ? `<button type="button" class="${SECCION}__icono" data-action="enlace" data-url="${escapar(esHerramienta ? `${enlace}/releases/latest` : enlace)}" data-tooltip="${escapar(esHerramienta ? t("descargar") : t("ver"))}" aria-label="${escapar(esHerramienta ? t("descargar") : t("ver"))}"><i class="fa-solid ${esHerramienta ? "fa-download" : "fa-arrow-up-right-from-square"}"></i></button>`
        : ""
    ].join("");
    return `
      <li class="${SECCION}__tarjeta${enUso ? ` ${SECCION}__tarjeta--uso` : ""}"
          data-tipo="${escapar(p.tipo)}" data-generos="${escapar(generos.join(" "))}" data-mio="${enUso || instalado ? "1" : ""}"
          data-texto="${escapar(normalizar(`${p.titulo} ${resumen} ${generos.map(genero).join(" ")}`))}">
        <div class="${SECCION}__portada">
          <img src="${escapar(portada)}" data-respaldo="${escapar(respaldo)}" alt="" loading="lazy">
          ${p.tipo !== "system" ? `<span class="${SECCION}__tipo">${escapar(tipoTexto)}</span>` : ""}
          ${sello ? `<span class="${SECCION}__sello"><i class="fa-solid fa-check"></i> ${escapar(sello)}</span>` : ""}
        </div>
        <div class="${SECCION}__cuerpo">
          <div class="${SECCION}__nombre"><strong>${escapar(p.titulo)}</strong>${p.version ? `<span>v${escapar(p.version)}</span>` : ""}</div>
          ${p.oficial ? `<span class="${SECCION}__autorizado"><i class="fa-solid fa-stamp"></i> ${escapar(t("autorizado"))}</span>` : ""}
          ${generos.length ? `<ul class="${SECCION}__generos">${generos.map(g => `<li>${escapar(genero(g))}</li>`).join("")}</ul>` : ""}
          <p class="${SECCION}__resumen" title="${escapar(resumen)}">${escapar(resumen)}</p>
          <div class="${SECCION}__acciones">${botones}</div>
        </div>
      </li>`;
  };

  // Aviso legal: lo ven todos al iniciar el mundo hasta que marcan «No volver a mostrar».
  const avisoHTML = () => `
    <div class="${SECCION}-legal">
      <i class="fa-solid fa-scale-balanced ${SECCION}-legal__icono"></i>
      <p>${t(oficial ? "avisoOficial" : "avisoNoOficial", { titulo: escapar(titulo) })}</p>
      <p>${t("avisoDerechos")}</p>
      <p class="${SECCION}-legal__apoyo">${escapar(t("avisoApoyo"))}</p>
      <label class="${SECCION}-legal__ocultar"><input type="checkbox" name="ocultar"> ${escapar(t("noMostrar"))}</label>
    </div>`;

  const mostrarAviso = async () => {
    const DialogV2 = foundry.applications?.api?.DialogV2;
    if (!DialogV2) return;
    const ocultar = await DialogV2.wait({
      window: { title: `${t("avisoTitulo")} · ${titulo}`, icon: "fa-solid fa-scale-balanced" },
      classes: [`${SECCION}-aviso`],
      position: { width: 460 },
      content: avisoHTML(),
      buttons: [{
        action: "ok",
        label: t("entendido"),
        icon: "fa-solid fa-check",
        default: true,
        callback: (_ev, boton) => Boolean(boton.form?.elements?.ocultar?.checked)
      }],
      rejectClose: false
    });
    if (ocultar === true) await game.settings.set(id, "avisoLegalOculto", true);
  };

  class SoporteApp extends foundry.applications.api.ApplicationV2 {
    constructor(options = {}) {
      super(options);
      this.pestana = options.pestana ?? "error";
      this.filtro = { texto: "", tipo: "todo", generos: new Set(), ocultar: false };
    }

    static DEFAULT_OPTIONS = {
      classes: [SECCION],
      tag: "div",
      window: { title: "Soporte", icon: "fa-solid fa-life-ring", resizable: true },
      position: { width: 760, height: 680 },
      actions: {
        issue: function () { abrir(urlIssue(this.textoInforme())); },
        correo: function () { abrir(urlCorreo(this.textoInforme())); },
        verIssues: () => abrir(`${repo}/issues`),
        copiar: (_ev, boton) => copiar(`${titulo} v${version()}\n${diagnostico()}`, boton),
        pestana: function (_ev, boton) { this.mostrar(boton.dataset.pestana); },
        tipo: function (_ev, boton) { this.filtro.tipo = boton.dataset.tipo; this.filtrar(); },
        genero: function (_ev, boton) {
          const g = boton.dataset.genero;
          if (this.filtro.generos.has(g)) this.filtro.generos.delete(g);
          else this.filtro.generos.add(g);
          this.filtrar();
        },
        quitarFiltros: function () {
          this.filtro = { texto: "", tipo: "todo", generos: new Set(), ocultar: false };
          const buscador = this.element.querySelector("[data-buscar]");
          if (buscador) buscador.value = "";
          const ocultar = this.element.querySelector("[data-ocultar]");
          if (ocultar) ocultar.checked = false;
          this.filtrar();
        },
        recopilatorio: () => abrir(RECOPILATORIO),
        kofi: () => abrir(KOFI),
        aviso: () => mostrarAviso(),
        enlace: (_ev, boton) => {
          const url = urlSegura(boton.dataset.url);
          if (url) abrir(url);
        },
        manifiesto: async (_ev, boton) => {
          const url = urlSegura(boton.dataset.url);
          if (url) await copiar(url, boton);
        }
      }
    };

    get title() {
      return `${t("titulo")} · ${titulo}`;
    }

    textoInforme() {
      const valor = nombre => this.element?.querySelector(`[name="${nombre}"]`)?.value ?? "";
      return { descripcion: valor("descripcion"), pasos: valor("pasos") };
    }

    async _renderHTML() {
      const errores = registroErrores();
      const pestana = (clave, icono, texto) =>
        `<button type="button" role="tab" data-action="pestana" data-pestana="${clave}"><i class="fa-solid ${icono}"></i> ${escapar(texto)}</button>`;
      const erroresTexto = errores.length === 0 ? t("sinErrores") : (errores.length === 1 ? t("unError") : t("errores", { n: errores.length }));
      return `
        <header class="${SECCION}__estado">
          <strong>${escapar(titulo)}</strong>
          <span class="${SECCION}__chip">v${escapar(version())}</span>
          <span class="${SECCION}__chip" data-version hidden></span>
          <span class="${SECCION}__chip${errores.length ? ` ${SECCION}__chip--aviso` : ""}"><i class="fa-solid ${errores.length ? "fa-triangle-exclamation" : "fa-circle-check"}"></i> ${escapar(erroresTexto)}</span>
        </header>
        <nav class="${SECCION}__pestanas" role="tablist">
          ${pestana("error", "fa-bug", t("errorCorto"))}
          ${pestana("otros", "fa-dice-d20", t("otrosCorto"))}
          ${pestana("apoyo", "fa-mug-hot", t("apoyoCorto"))}
        </nav>

        <section class="${SECCION}__bloque" role="tabpanel" data-seccion="error">
          <p class="${SECCION}__nueva" data-nueva hidden></p>
          <label class="${SECCION}__campo">
            <span>${escapar(t("queHaPasado"))}</span>
            <textarea name="descripcion" rows="3" placeholder="${escapar(t("queHaPasadoAyuda"))}"></textarea>
          </label>
          <label class="${SECCION}__campo">
            <span>${escapar(t("pasos"))}</span>
            <textarea name="pasos" rows="3" placeholder="${escapar(t("pasosAyuda"))}"></textarea>
          </label>
          <div class="${SECCION}__envio">
            <span class="${SECCION}__rotulo">${escapar(t("enviarPor"))}</span>
            <div class="${SECCION}__opciones">
              <button type="button" class="${SECCION}__opcion" data-action="issue">
                <i class="fa-brands fa-github"></i>
                <span><strong>${escapar(t("github"))}</strong><small>${escapar(t("githubAyuda"))}</small></span>
              </button>
              <button type="button" class="${SECCION}__opcion" data-action="correo">
                <i class="fa-solid fa-envelope"></i>
                <span><strong>${escapar(t("correo"))}</strong><small>${escapar(t("correoAyuda"))} ${escapar(CORREO)}</small></span>
              </button>
            </div>
          </div>
          <details class="${SECCION}__detalle">
            <summary>${escapar(t("queSeEnvia"))}</summary>
            <div class="${SECCION}__diagnostico">
              <pre>${escapar(diagnostico())}</pre>
              <button type="button" data-action="copiar"><i class="fa-solid fa-clipboard"></i> ${escapar(t("copiar"))}</button>
            </div>
          </details>
          <a class="${SECCION}__enlace" data-action="verIssues"><i class="fa-solid fa-list"></i> ${escapar(t("verIssues"))}</a>
        </section>

        <section class="${SECCION}__bloque" role="tabpanel" data-seccion="otros">
          <div class="${SECCION}__filtros">
            <label class="${SECCION}__buscar"><i class="fa-solid fa-magnifying-glass"></i>
              <input type="search" data-buscar placeholder="${escapar(t("buscar"))}" aria-label="${escapar(t("buscar"))}">
            </label>
            <div class="${SECCION}__segmentos" role="group">
              <button type="button" data-action="tipo" data-tipo="todo">${escapar(t("todo"))}</button>
              <button type="button" data-action="tipo" data-tipo="system">${escapar(t("sistemas"))}</button>
              <button type="button" data-action="tipo" data-tipo="module">${escapar(t("modulos"))}</button>
            </div>
            <label class="${SECCION}__ocultar"><input type="checkbox" data-ocultar> ${escapar(t("ocultarMios"))}</label>
          </div>
          <div class="${SECCION}__generosFiltro" data-generos-filtro></div>
          <p class="${SECCION}__contador" data-contador></p>
          <ul class="${SECCION}__catalogo" data-catalogo><li class="${SECCION}__ayuda">${escapar(t("cargando"))}</li></ul>
          <div class="${SECCION}__vacio" data-vacio hidden>
            <p>${escapar(t("sinResultados"))}</p>
            <button type="button" data-action="quitarFiltros"><i class="fa-solid fa-filter-circle-xmark"></i> ${escapar(t("quitarFiltros"))}</button>
          </div>
          <button type="button" class="${SECCION}__secundario" data-action="recopilatorio"><i class="fa-solid fa-book-open"></i> ${escapar(t("verRecopilatorio"))}</button>
        </section>

        <section class="${SECCION}__bloque ${SECCION}__apoyo" role="tabpanel" data-seccion="apoyo">
          <i class="fa-solid fa-mug-hot ${SECCION}__taza"></i>
          <p>${escapar(t("apoyoTexto"))}</p>
          <button type="button" class="${SECCION}__kofi" data-action="kofi"><i class="fa-solid fa-mug-hot"></i> ${escapar(t("kofi"))}</button>
        </section>

        <footer class="${SECCION}__pie">
          ${esSistema ? `<a data-action="aviso"><i class="fa-solid fa-scale-balanced"></i> ${escapar(t(oficial ? "pieOficial" : "pieNoOficial"))}</a>` : "<span></span>"}
          <span>
            <a href="${escapar(repo)}" target="_blank" rel="noopener">${escapar(t("repo"))}</a> ·
            <a href="${RECOPILATORIO}" target="_blank" rel="noopener">${escapar(t("verRecopilatorio"))}</a>
          </span>
        </footer>`;
    }

    mostrar(clave) {
      this.pestana = clave;
      for (const el of this.element.querySelectorAll("[data-pestana]")) {
        el.setAttribute("aria-selected", String(el.dataset.pestana === clave));
      }
      for (const el of this.element.querySelectorAll("[data-seccion]")) el.hidden = el.dataset.seccion !== clave;
    }

    // Filtra las tarjetas ya pintadas, sin volver a pintar la ventana.
    filtrar() {
      const raiz = this.element;
      if (!raiz) return;
      const { texto, tipo, generos, ocultar } = this.filtro;
      const palabras = normalizar(texto).split(/\s+/).filter(Boolean);
      const tarjetas = [...raiz.querySelectorAll(`.${SECCION}__tarjeta`)];
      let visibles = 0;
      for (const el of tarjetas) {
        const suyos = el.dataset.generos.split(" ");
        const ve = (tipo === "todo" || el.dataset.tipo === tipo)
          && (!ocultar || !el.dataset.mio)
          && [...generos].every(g => suyos.includes(g))
          && palabras.every(p => el.dataset.texto.includes(p));
        el.hidden = !ve;
        if (ve) visibles++;
      }
      for (const b of raiz.querySelectorAll("[data-action=tipo]")) b.setAttribute("aria-pressed", String(b.dataset.tipo === tipo));
      for (const b of raiz.querySelectorAll("[data-action=genero]")) b.setAttribute("aria-pressed", String(generos.has(b.dataset.genero)));
      const contador = raiz.querySelector("[data-contador]");
      if (contador) contador.textContent = tarjetas.length ? t("contador", { n: visibles, total: tarjetas.length }) : "";
      const vacio = raiz.querySelector("[data-vacio]");
      if (vacio) vacio.hidden = !(tarjetas.length && !visibles);
    }

    _replaceHTML(resultado, contenido) {
      contenido.innerHTML = resultado;
    }

    async _onRender(context, options) {
      await super._onRender?.(context, options);
      const raiz = this.element;
      this.mostrar(this.pestana);
      const buscador = raiz.querySelector("[data-buscar]");
      const ocultar = raiz.querySelector("[data-ocultar]");
      // Al volver a pintar, los controles conservan el filtro que había.
      if (buscador) buscador.value = this.filtro.texto;
      if (ocultar) ocultar.checked = this.filtro.ocultar;
      buscador?.addEventListener("input", ev => { this.filtro.texto = ev.target.value; this.filtrar(); });
      ocultar?.addEventListener("change", ev => { this.filtro.ocultar = ev.target.checked; this.filtrar(); });

      const lista = raiz.querySelector("[data-catalogo]");
      const datos = await leerCatalogo();
      if (!lista?.isConnected) return;
      if (!datos) {
        lista.innerHTML = `<li class="${SECCION}__ayuda">${escapar(t("sinCatalogo"))}</li>`;
        return;
      }

      const propio = datos.paquetes.find(p => p.id === id);
      if (propio?.version) {
        const nueva = esMasNueva(propio.version, version());
        const chip = raiz.querySelector("[data-version]");
        chip.hidden = false;
        chip.classList.toggle(`${SECCION}__chip--aviso`, nueva);
        chip.innerHTML = `<i class="fa-solid ${nueva ? "fa-arrow-up" : "fa-circle-check"}"></i> ${escapar(nueva ? t("nueva", { v: propio.version }) : t("alDia"))}`;
        const aviso = raiz.querySelector("[data-nueva]");
        aviso.hidden = !nueva;
        aviso.textContent = t("nuevaAyuda");
      }

      const otros = datos.paquetes.filter(p => p.id !== id);
      // Primero lo que no tienes, luego sistemas antes que módulos, y por nombre.
      const orden = p => (estaEnUso(p) || estaInstalado(p) ? 2 : 0) + (p.tipo === "module" ? 1 : 0);
      otros.sort((a, b) => orden(a) - orden(b) || String(a.titulo).localeCompare(String(b.titulo), idioma()));
      lista.innerHTML = otros.map(tarjeta).join("");
      for (const img of lista.querySelectorAll("img")) {
        img.addEventListener("error", () => {
          const respaldo = img.dataset.respaldo;
          if (respaldo && img.src !== respaldo) img.src = respaldo;
          else img.closest(`.${SECCION}__portada`)?.classList.add(`${SECCION}__portada--vacia`);
        });
      }

      const recuento = new Map();
      for (const p of otros) for (const g of p.generos ?? []) recuento.set(g, (recuento.get(g) ?? 0) + 1);
      const filtroGeneros = raiz.querySelector("[data-generos-filtro]");
      filtroGeneros.innerHTML = [...recuento.entries()]
        .sort((a, b) => b[1] - a[1] || genero(a[0]).localeCompare(genero(b[0]), idioma()))
        .map(([g, n]) => `<button type="button" data-action="genero" data-genero="${escapar(g)}">${escapar(genero(g))} <span>${n}</span></button>`)
        .join("");
      this.filtrar();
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
    if (esSistema) {
      game.settings.register(id, "avisoLegalOculto", { scope: "client", config: false, type: Boolean, default: false });
    }
  });

  if (esSistema) {
    Hooks.once("ready", () => {
      if (!game.settings.get(id, "avisoLegalOculto")) mostrarAviso();
    });
  }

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
  const S = SECCION;
  // Tonos sacados del color del texto, para que encaje con el tema de cada sistema.
  const tinte = p => `color-mix(in srgb, currentColor ${p}%, transparent)`;
  const acento = "var(--color-border-highlight, #ff6400)";
  const estilo = doc.createElement("style");
  estilo.id = `${S}-estilos`;
  estilo.textContent = `
    .${S} .window-content { display: flex; flex-direction: column; gap: 0.75rem; overflow-y: auto; }
    .${S} [hidden] { display: none !important; }
    .${S} a[data-action] { cursor: pointer; }

    .${S}__estado { display: flex; flex-wrap: wrap; align-items: center; gap: 0.4rem; }
    .${S}__estado strong { font-size: var(--font-size-16, 1.05rem); margin-right: 0.2rem; }
    .${S}__chip { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.1rem 0.55rem; border-radius: 999px; font-size: var(--font-size-12, 0.8rem); background: ${tinte(10)}; white-space: nowrap; }
    .${S}__chip--aviso { background: color-mix(in srgb, var(--color-level-warning, #d98c00) 22%, transparent); font-weight: bold; }

    .${S}__pestanas { display: flex; gap: 0.25rem; border-bottom: 1px solid ${tinte(25)}; }
    .${S}__pestanas > button { flex: 1; border: none; border-bottom: 2px solid transparent; border-radius: 0; background: none; box-shadow: none; opacity: 0.65; }
    .${S}__pestanas > button:hover { opacity: 0.9; }
    .${S}__pestanas > button[aria-selected="true"] { opacity: 1; border-bottom-color: ${acento}; font-weight: bold; }

    .${S}__bloque { display: flex; flex-direction: column; gap: 0.6rem; }
    .${S}__bloque p { margin: 0; }
    .${S}__ayuda { font-size: var(--font-size-12, 0.8rem); opacity: 0.8; list-style: none; }

    .${S}__nueva { padding: 0.45rem 0.6rem; border-left: 3px solid var(--color-level-warning, #d98c00); background: color-mix(in srgb, var(--color-level-warning, #d98c00) 12%, transparent); font-size: var(--font-size-13, 0.85rem); }
    .${S}__campo { display: flex; flex-direction: column; gap: 0.25rem; }
    .${S}__campo > span, .${S}__rotulo { font-weight: bold; font-size: var(--font-size-13, 0.85rem); }
    .${S}__campo textarea { width: 100%; min-height: 4.2rem; resize: vertical; font-family: inherit; }
    .${S}__envio { display: flex; flex-direction: column; gap: 0.3rem; }
    .${S}__opciones { display: grid; grid-template-columns: repeat(auto-fit, minmax(14rem, 1fr)); gap: 0.5rem; }
    .${S}__opcion { display: flex; align-items: center; gap: 0.7rem; height: auto; min-height: 4rem; padding: 0.6rem 0.8rem; text-align: left; line-height: 1.25; border: 1px solid ${tinte(30)}; border-radius: 6px; background: ${tinte(6)}; transition: background-color 120ms, border-color 120ms; }
    .${S}__opcion:hover, .${S}__opcion:focus-visible { border-color: ${acento}; background: ${tinte(12)}; }
    .${S}__opcion:active { transform: scale(0.98); }
    .${S}__opcion > i { font-size: 1.6rem; width: 2rem; text-align: center; flex: none; }
    .${S}__opcion > span { display: flex; flex-direction: column; gap: 0.15rem; min-width: 0; }
    .${S}__opcion small { font-size: var(--font-size-12, 0.78rem); opacity: 0.8; white-space: normal; overflow-wrap: anywhere; }
    .${S}__detalle summary { cursor: pointer; font-size: var(--font-size-12, 0.8rem); opacity: 0.8; }
    .${S}__diagnostico { display: flex; gap: 0.4rem; align-items: flex-start; margin-top: 0.3rem; }
    .${S}__diagnostico pre { flex: 1; margin: 0; max-height: 9rem; overflow: auto; white-space: pre-wrap; word-break: break-word; font-size: var(--font-size-11, 0.72rem); padding: 0.4rem; border-radius: 4px; background: ${tinte(7)}; }
    .${S}__diagnostico button { flex: none; width: auto; white-space: nowrap; }
    .${S}__enlace { align-self: flex-start; font-size: var(--font-size-12, 0.8rem); opacity: 0.85; }

    .${S}__filtros { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
    .${S}__buscar { flex: 1 1 14rem; display: flex; align-items: center; gap: 0.4rem; padding: 0 0.5rem; border: 1px solid ${tinte(30)}; border-radius: 6px; background: ${tinte(5)}; }
    .${S}__buscar:focus-within { border-color: ${acento}; }
    .${S}__buscar input { flex: 1; min-width: 0; border: none; background: none; box-shadow: none; outline: none; color: inherit; height: 2rem; }
    .${S}__segmentos { display: inline-flex; border: 1px solid ${tinte(30)}; border-radius: 6px; overflow: hidden; }
    .${S}__segmentos > button { width: auto; border: none; border-radius: 0; background: none; box-shadow: none; padding: 0 0.7rem; height: 2rem; line-height: 2rem; }
    .${S}__segmentos > button + button { border-left: 1px solid ${tinte(30)}; }
    .${S}__segmentos > button[aria-pressed="true"] { background: ${tinte(16)}; font-weight: bold; }
    .${S}__ocultar { display: inline-flex; align-items: center; gap: 0.3rem; font-size: var(--font-size-12, 0.8rem); white-space: nowrap; }
    .${S}__generosFiltro { display: flex; flex-wrap: wrap; gap: 0.3rem; }
    .${S}__generosFiltro > button { width: auto; height: auto; line-height: 1.6; padding: 0 0.6rem; border-radius: 999px; border: 1px solid ${tinte(30)}; background: none; box-shadow: none; font-size: var(--font-size-12, 0.8rem); }
    .${S}__generosFiltro > button span { opacity: 0.6; font-variant-numeric: tabular-nums; }
    .${S}__generosFiltro > button[aria-pressed="true"] { border-color: ${acento}; background: color-mix(in srgb, ${acento} 20%, transparent); font-weight: bold; }
    .${S}__contador { font-size: var(--font-size-12, 0.8rem); opacity: 0.7; font-variant-numeric: tabular-nums; }

    .${S}__catalogo { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(13.5rem, 1fr)); gap: 0.7rem; }
    .${S}__tarjeta { display: flex; flex-direction: column; min-width: 0; border: 1px solid ${tinte(22)}; border-radius: 8px; overflow: hidden; background: ${tinte(4)}; transition: border-color 120ms, transform 120ms; }
    .${S}__tarjeta:hover { border-color: ${tinte(45)}; transform: translateY(-1px); }
    .${S}__tarjeta--uso { border-color: ${acento}; }
    .${S}__portada { position: relative; aspect-ratio: 16 / 10; background: linear-gradient(135deg, ${tinte(16)}, ${tinte(4)}); overflow: hidden; }
    .${S}__portada img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: top center; border: none; }
    .${S}__portada--vacia img { visibility: hidden; }
    .${S}__tipo, .${S}__sello { position: absolute; top: 0.4rem; padding: 0.05rem 0.45rem; border-radius: 4px; font-size: var(--font-size-11, 0.7rem); color: #fff; background: rgba(0, 0, 0, 0.65); backdrop-filter: blur(2px); }
    .${S}__tipo { left: 0.4rem; }
    .${S}__sello { right: 0.4rem; background: color-mix(in srgb, ${acento} 85%, #000); }
    .${S}__cuerpo { flex: 1; display: flex; flex-direction: column; gap: 0.35rem; padding: 0.55rem 0.65rem 0.65rem; }
    .${S}__nombre { display: flex; align-items: baseline; justify-content: space-between; gap: 0.4rem; }
    .${S}__nombre strong { font-size: var(--font-size-14, 0.95rem); line-height: 1.2; }
    .${S}__nombre span { flex: none; font-size: var(--font-size-11, 0.7rem); opacity: 0.65; font-variant-numeric: tabular-nums; }
    .${S}__autorizado { align-self: flex-start; display: inline-flex; align-items: center; gap: 0.3rem; font-size: var(--font-size-11, 0.7rem); font-weight: bold; padding: 0.05rem 0.45rem; border-radius: 4px; border: 1px solid ${acento}; }
    .${S}__generos { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 0.25rem; }
    .${S}__generos li { font-size: var(--font-size-11, 0.7rem); padding: 0 0.4rem; border-radius: 999px; background: ${tinte(10)}; }
    .${S}__resumen { font-size: var(--font-size-12, 0.8rem); line-height: 1.35; opacity: 0.85; display: -webkit-box; -webkit-line-clamp: 4; -webkit-box-orient: vertical; overflow: hidden; }
    .${S}__acciones { display: flex; gap: 0.35rem; margin-top: auto; padding-top: 0.2rem; }
    .${S}__acciones button { height: 2rem; line-height: 1; }
    .${S}__instalar { flex: 1; font-weight: bold; white-space: nowrap; }
    .${S}__icono { flex: none; width: 2rem; padding: 0; }
    .${S}__vacio { display: flex; flex-direction: column; align-items: center; gap: 0.5rem; padding: 1.5rem; border: 1px dashed ${tinte(30)}; border-radius: 8px; }
    .${S}__vacio button { width: auto; }
    .${S}__secundario { align-self: center; width: auto; }

    .${S}__apoyo { flex: 1; align-items: center; justify-content: center; text-align: center; padding: 1rem 3rem; }
    .${S}__apoyo p { max-width: 32rem; }
    .${S}__taza { font-size: 2.4rem; color: #29abe0; }
    .${S}__kofi { width: auto; padding: 0 1rem; background: #29abe0 !important; color: #fff !important; border-color: #1f8fbd !important; }
    .${S}__kofi:hover { background: #1f8fbd !important; }

    .${S}__pie { display: flex; justify-content: space-between; gap: 0.5rem; flex-wrap: wrap; margin-top: auto; padding-top: 0.4rem; border-top: 1px solid ${tinte(18)}; font-size: var(--font-size-12, 0.8rem); opacity: 0.75; }
    .${S}__pie a { color: inherit; text-decoration: underline dotted; text-underline-offset: 2px; }
    .${S}__pie a:hover { opacity: 1; text-decoration-style: solid; }
        section.${S} { gap: 0.25rem; }

    .${S}-aviso .window-content { padding: 1rem 1.2rem; }
    .${S}-legal { display: grid; grid-template-columns: auto 1fr; column-gap: 0.9rem; row-gap: 0.55rem; align-items: start; }
    .${S}-legal p, .${S}-legal label { grid-column: 2; margin: 0; line-height: 1.4; }
    .${S}-legal__icono { grid-row: 1 / span 3; font-size: 2rem; opacity: 0.8; padding-top: 0.15rem; }
    .${S}-legal__apoyo { font-style: italic; opacity: 0.85; }
    .${S}-legal__ocultar { display: inline-flex; align-items: center; gap: 0.35rem; font-size: var(--font-size-12, 0.8rem); opacity: 0.85; }
  `;
  doc.head.append(estilo);
}
