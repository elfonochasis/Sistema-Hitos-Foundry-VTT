/**
 * Soporte y otros sistemas de elfonochasis.
 *
 * Añade dentro de Foundry:
 *  - Un botón «Soporte y otros sistemas» en la configuración del paquete
 *    (Configurar ajustes → este sistema o módulo).
 *  - Una sección «Soporte y comunidad» en la pestaña de ajustes de la barra lateral.
 *
 * La ventana permite abrir una incidencia en el repositorio (con las versiones ya
 * rellenadas), escribir un correo y visitar el recopilatorio con el resto de
 * sistemas y módulos.
 *
 * Este archivo es igual en todos los sistemas y módulos de elfonochasis; sólo cambia
 * la llamada a registrarSoporte() desde el punto de entrada de cada paquete.
 */

const CORREO = "elfonochasis@gmail.com";
const RECOPILATORIO = "https://github.com/elfonochasis/recopilatorio_foundryvtt";
const SECCION = "elfonochasis-soporte";

const TEXTOS = {
  es: {
    menuNombre: "Soporte y otros sistemas",
    menuBoton: "Abrir",
    menuAyuda: "Informa de un problema, propón una mejora o descubre el resto de sistemas y módulos del autor.",
    titulo: "Soporte y otros sistemas",
    seccion: "Soporte y comunidad",
    informar: "Informar de un problema",
    problemaTitulo: "¿Has encontrado un problema?",
    problemaTexto: "Si algo no funciona como debería o tienes una sugerencia, cuéntamelo. Indica qué hacías, qué esperabas que pasara y qué pasó; las versiones se rellenan solas.",
    issue: "Abrir una incidencia en GitHub",
    issueAyuda: "Necesitas una cuenta de GitHub. Es la mejor opción: queda registrada y puedes seguir su estado.",
    correo: "Escribir un correo",
    correoAyuda: "Si no tienes cuenta de GitHub, escribe a",
    otrosTitulo: "Más sistemas y módulos",
    otrosTexto: "Este paquete forma parte de una colección de sistemas y módulos para Foundry VTT en español.",
    otros: "Ver el recopilatorio",
    repo: "Repositorio",
    plantilla: "**Describe el problema**\n\n\n**Pasos para reproducirlo**\n1. \n2. \n\n**Qué esperabas que pasara**\n\n\n**Versiones**\n"
  },
  en: {
    menuNombre: "Support and other systems",
    menuBoton: "Open",
    menuAyuda: "Report a problem, suggest an improvement or discover the author's other systems and modules.",
    titulo: "Support and other systems",
    seccion: "Support and community",
    informar: "Report a problem",
    problemaTitulo: "Found a problem?",
    problemaTexto: "If something doesn't work as it should, or you have a suggestion, let me know. Say what you were doing, what you expected and what happened; versions are filled in automatically.",
    issue: "Open an issue on GitHub",
    issueAyuda: "Requires a GitHub account. This is the best option: the report is tracked and you can follow its progress.",
    correo: "Send an email",
    correoAyuda: "If you don't have a GitHub account, write to",
    otrosTitulo: "More systems and modules",
    otrosTexto: "This package is part of a collection of Spanish-language systems and modules for Foundry VTT.",
    otros: "See the collection",
    repo: "Repository",
    plantilla: "**Describe the problem**\n\n\n**Steps to reproduce**\n1. \n2. \n\n**Expected behaviour**\n\n\n**Versions**\n"
  }
};

const t = clave => {
  const lang = game.i18n?.lang ?? "es";
  return (TEXTOS[lang] ?? (lang === "ca" ? TEXTOS.es : TEXTOS.en))[clave];
};

const escapar = texto => String(texto).replace(/[&<>"']/g, c => (
  { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]
));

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

  const versiones = () => {
    const lineas = [
      `- ${titulo}: ${version()}`,
      `- Foundry VTT: ${game.version ?? game.release?.version ?? "?"}`
    ];
    if (tipo === "module") lineas.push(`- ${game.system.title ?? game.system.id}: ${game.system.version}`);
    return lineas.join("\n");
  };

  const urlIssue = () => {
    const titulo_ = encodeURIComponent(`[v${version()}] `);
    const cuerpo = encodeURIComponent(`${t("plantilla")}${versiones()}\n`);
    return `${repo}/issues/new?title=${titulo_}&body=${cuerpo}`;
  };

  const urlCorreo = () => {
    const asunto = encodeURIComponent(`[${titulo} v${version()}] `);
    const cuerpo = encodeURIComponent(`${t("plantilla").replace(/\*\*/g, "")}${versiones()}\n`);
    return `mailto:${CORREO}?subject=${asunto}&body=${cuerpo}`;
  };

  const abrir = url => window.open(url, "_blank", "noopener");

  class SoporteApp extends foundry.applications.api.ApplicationV2 {
    static DEFAULT_OPTIONS = {
      classes: [SECCION],
      tag: "div",
      window: { title: "Soporte", icon: "fa-solid fa-life-ring", resizable: false },
      position: { width: 480, height: "auto" },
      actions: {
        issue: () => abrir(urlIssue()),
        correo: () => abrir(urlCorreo()),
        recopilatorio: () => abrir(RECOPILATORIO)
      }
    };

    get title() {
      return `${t("titulo")} · ${titulo}`;
    }

    async _renderHTML() {
      return `
        <section class="${SECCION}__bloque">
          <h3><i class="fa-solid fa-bug"></i> ${escapar(t("problemaTitulo"))}</h3>
          <p>${escapar(t("problemaTexto"))}</p>
          <button type="button" data-action="issue"><i class="fa-brands fa-github"></i> ${escapar(t("issue"))}</button>
          <p class="${SECCION}__ayuda">${escapar(t("issueAyuda"))}</p>
          <button type="button" data-action="correo"><i class="fa-solid fa-envelope"></i> ${escapar(t("correo"))}</button>
          <p class="${SECCION}__ayuda">${escapar(t("correoAyuda"))} <a href="mailto:${CORREO}">${CORREO}</a>.</p>
        </section>
        <section class="${SECCION}__bloque">
          <h3><i class="fa-solid fa-dice-d20"></i> ${escapar(t("otrosTitulo"))}</h3>
          <p>${escapar(t("otrosTexto"))}</p>
          <button type="button" data-action="recopilatorio"><i class="fa-solid fa-book-open"></i> ${escapar(t("otros"))}</button>
        </section>
        <footer class="${SECCION}__pie">
          ${escapar(titulo)} v${escapar(version())} ·
          <a href="${repo}" target="_blank" rel="noopener">${escapar(t("repo"))}</a>
        </footer>`;
    }

    _replaceHTML(resultado, contenido) {
      contenido.innerHTML = resultado;
    }
  }

  Hooks.once("init", () => {
    insertarEstilos();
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
  // activos (por ejemplo, un sistema y Adventure Forge), cada uno añade su botón.
  Hooks.on("renderSettings", (_app, html) => {
    const raiz = html instanceof HTMLElement ? html : html?.[0];
    if (!raiz) return;
    const doc = raiz.ownerDocument ?? document; // v14: la barra lateral puede estar en otra ventana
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

    if (!seccion.querySelector(`[data-paquete="${id}"]`)) {
      const boton = doc.createElement("button");
      boton.type = "button";
      boton.dataset.paquete = id;
      boton.innerHTML = `<i class="fa-solid fa-bug"></i> ${escapar(t("informar"))}: ${escapar(titulo)}`;
      boton.addEventListener("click", () => new SoporteApp().render({ force: true }));
      const otros = seccion.querySelector("[data-recopilatorio]");
      if (otros) otros.before(boton);
      else seccion.append(boton);
    }

    if (!seccion.querySelector("[data-recopilatorio]")) {
      const boton = doc.createElement("button");
      boton.type = "button";
      boton.dataset.recopilatorio = "";
      boton.innerHTML = `<i class="fa-solid fa-dice-d20"></i> ${escapar(t("otrosTitulo"))}`;
      boton.addEventListener("click", () => abrir(RECOPILATORIO));
      seccion.append(boton);
    }
  });
}

function insertarEstilos(doc = document) {
  if (doc.getElementById(`${SECCION}-estilos`)) return;
  const estilo = doc.createElement("style");
  estilo.id = `${SECCION}-estilos`;
  estilo.textContent = `
    .${SECCION} .window-content { display: flex; flex-direction: column; gap: 0.75rem; }
    .${SECCION}__bloque { display: flex; flex-direction: column; gap: 0.4rem; }
    .${SECCION}__bloque h3 { margin: 0; border-bottom: 1px solid var(--color-border, currentColor); padding-bottom: 0.2rem; }
    .${SECCION}__bloque p { margin: 0; }
    .${SECCION}__ayuda { font-size: var(--font-size-12, 0.8rem); opacity: 0.8; }
    .${SECCION}__pie { font-size: var(--font-size-12, 0.8rem); opacity: 0.7; text-align: right; }
    section.${SECCION} { gap: 0.25rem; }
  `;
  doc.head.append(estilo);
}
