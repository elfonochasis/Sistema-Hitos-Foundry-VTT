/**
 * Hace las capturas del README sin Foundry: carga el sistema con la imitación de
 * foundry-falso.mjs, pinta lo que pide capturas.config.mjs y lo fotografía con Chrome.
 *
 *   node tools/capturas/capturar.mjs [nombre…]
 *
 * Necesita handlebars, jsdom y playwright (npm install --no-save handlebars jsdom playwright)
 * y Chrome o Chromium (ruta en CHROME si no se encuentra).
 * Es el mismo archivo en todos los paquetes de elfonochasis.
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath, pathToFileURL } from "node:url";
import { cargarPaquete } from "./foundry-falso.mjs";

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..", "..");
const config = (await import(pathToFileURL(path.join(AQUI, "capturas.config.mjs")))).default;
const solo = process.argv.slice(2);
const requerir = createRequire(import.meta.url);
const BASES = [RAIZ, path.join(RAIZ, "tools"), AQUI, process.env.NODE_MODULES, "/opt/npm-tools/node_modules"].filter(Boolean);
const buscar = (...nombres) => { for (const n of nombres) for (const b of BASES) { try { return requerir(requerir.resolve(n, { paths: [b] })); } catch { /* */ } } throw new Error(`Falta ${nombres[0]}: npm install --no-save ${nombres[0]}`); };
const { chromium } = buscar("playwright", "playwright-core");

// Cada pasada (p. ej. un juego distinto del mismo sistema) se pinta en su propio proceso,
// porque el sistema lee algunos ajustes una sola vez, al arrancar.
if (config.pasadas && !process.env.CAPTURAS_PASADA) {
  for (const p of config.pasadas) { try { execFileSync(process.execPath, [fileURLToPath(import.meta.url), ...solo], { stdio: "inherit", env: { ...process.env, CAPTURAS_PASADA: p.id } }); } catch { console.error(`La pasada ${p.id} ha fallado.`); } }
  process.exit(0);
}
const pasada = config.pasadas?.find(p => p.id === process.env.CAPTURAS_PASADA) ?? {};
const sistema = await cargarPaquete({ raiz: RAIZ, idioma: config.idioma ?? "es", ajustesIniciales: { ...(config.ajustes ?? {}), ...(pasada.ajustes ?? {}) }, antes: config.antes });
sistema.pasada = pasada;
const { manifiesto, prefijo } = sistema;
const capturas = await (pasada.capturas ?? config.capturas)(sistema);
if (sistema.avisos.length) console.warn(`Avisos del pintado (${sistema.avisos.length}):\n  ${[...new Set(sistema.avisos)].slice(0, 15).join("\n  ")}`);

// Font Awesome local si está; si no, el CDN.
const FA = [process.env.FA, ...BASES.map(b => path.join(b, b.endsWith("node_modules") ? "" : "node_modules", "@fortawesome/fontawesome-free"))].filter(Boolean).find(p => fs.existsSync(path.join(p, "css/all.min.css")));
const css = [...(manifiesto.styles ?? []).map(s => (typeof s === "string" ? s : s.src)), ...(config.estilos ?? [])];
const NUCLEO = `
:root { --font-primary: Signika, "Segoe UI", sans-serif; --font-size-11: 11px; --font-size-12: 12px; --font-size-13: 13px; --font-size-14: 14px; --font-size-16: 16px; --font-size-20: 20px;
  --color-text-primary: #e7e3d9; --color-text-secondary: #b5b3a4; --color-text-emphatic: #fff; --color-border: #5a5650; --color-border-highlight: #ff6400; --color-warm-1: #ee9b3a; --color-cool-5: #1b1d24; --color-dark-1: #000; --color-light-1: #fff; --color-shadow-primary: #ff0000; }
* { box-sizing: border-box; } body { margin: 0; padding: 24px; background: #2c2d33 radial-gradient(circle at 30% 20%, #3b3d46, #22232a); font: 14px var(--font-primary); color: var(--color-text-primary); display: flex; gap: 24px; align-items: flex-start; flex-wrap: wrap; width: max-content; }
.application { position: relative; display: flex; flex-direction: column; background: #1b1d24; border: 1px solid #000; border-radius: 6px; box-shadow: 0 0 20px #000a; overflow: hidden; max-height: none; color: var(--color-text-primary); }
.application > .window-header { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 10px; background: #0b0a13cc; border-bottom: 1px solid #000; flex: none; }
.application > .window-header .window-title { flex: 1; margin: 0; font-size: 14px; font-weight: normal; border: none; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.application > .window-header .header-control { background: none; border: none; color: inherit; width: 24px; height: 24px; min-height: 0; padding: 0; font-family: "Font Awesome 6 Free"; font-weight: 900; font-size: 14px; box-shadow: none; }
.application .window-header .header-control { background: none !important; border: none !important; box-shadow: none !important; outline: none !important; font-family: "Font Awesome 6 Free" !important; font-weight: 900 !important; }
.application > .window-content { flex: 1; display: flex; flex-direction: column; padding: 16px; overflow: hidden; min-height: 0; }
button { font: inherit; } input, select, textarea { font: inherit; } select { min-width: 0; }
.tab:not(.active)[data-tab] { display: none; } nav .item, nav a[data-tab] { cursor: pointer; }
img { max-width: 100%; }
.application.dialog > .window-content { padding: 12px 16px; }
.dialog-form { display: flex; flex-direction: column; gap: 12px; margin: 0; } .dialog-content { display: flex; flex-direction: column; gap: 8px; }
.form-footer { display: flex; gap: 8px; margin: 0; } .form-footer > button { flex: 1; }
button { min-height: 30px; padding: 0 10px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; background: #ffffff14; border: 1px solid #6b6a67; border-radius: 4px; color: inherit; }
input[type=text], input[type=number], input:not([type]), select { height: 28px; padding: 0 6px; background: #0000004d; border: 1px solid #6b6a67; border-radius: 4px; color: inherit; }
.form-group { display: flex; align-items: center; gap: 8px; margin: 0; } .form-group > label { flex: 2; } .form-group > .form-fields, .form-group > input, .form-group > select { flex: 3; }
#chat { padding: 8px; background: #0b0a13e6; border: 1px solid #000; border-radius: 6px; box-shadow: 0 0 20px #000a; }
.chat-log { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
.chat-message { padding: 6px 8px 8px; background: #26252b; border: 1px solid #000; border-radius: 6px; color: var(--color-text-primary); }
.chat-message .message-header { display: flex; align-items: baseline; gap: 6px; margin-bottom: 4px; font-size: 12px; color: var(--color-text-secondary); }
.chat-message .message-sender { flex: 1; margin: 0; font-size: 13px; font-weight: bold; color: var(--color-text-primary); }
.dice-roll .dice-formula, .dice-roll .dice-total { text-align: center; padding: 2px; margin: 4px 0; background: #0003; border: 1px solid #0006; border-radius: 4px; } .dice-roll .dice-total { font-size: 20px; font-weight: bold; } .dice-tooltip { display: none; }
`;

// Lo que el sistema haya puesto en el documento (tema del juego, variables CSS, estilos inyectados) pasa a la página.
const docSim = globalThis.document;
const htmlSim = { clases: docSim.documentElement.className, estilo: docSim.documentElement.getAttribute("style") ?? "", cuerpo: docSim.body.className, estiloCuerpo: docSim.body.getAttribute("style") ?? "",
  cabeza: [...docSim.head.querySelectorAll("style, link[rel=stylesheet]")].map(e => e.outerHTML).join("\n") };
const marco = (c, i) => `<!doctype html><html lang="${config.idioma ?? "es"}" class="${htmlSim.clases}" style="${htmlSim.estilo.replaceAll('"', "&quot;")}"><head><meta charset="utf-8">
<link rel="stylesheet" href="${FA ? "/fa/css/all.min.css" : "https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css"}">
<style>${NUCLEO}</style>
${css.map(s => `<link rel="stylesheet" href="/${prefijo}${s}">`).join("\n")}
${htmlSim.cabeza}
<style>${config.cssPagina ?? ""}${c.css ?? ""}</style></head>
<body class="${["game", "system-" + manifiesto.id, "theme-dark", htmlSim.cuerpo, ...(config.clasesBody ?? []), ...(c.clasesBody ?? [])].join(" ")}" style="${htmlSim.estiloCuerpo.replaceAll('"', "&quot;")}" data-captura="${i}">${c.html}</body></html>`;

// Las rutas de Foundry ("systems/<id>/…", "icons/…") se sirven por HTTP: Chrome no deja usar máscaras ni fuentes desde file://.
const icono = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="#444"/><circle cx="50" cy="38" r="18" fill="#888"/><path d="M18 92c4-22 18-32 32-32s28 10 32 32z" fill="#888"/></svg>`;
const tipos = { ".css": "text/css", ".js": "text/javascript", ".mjs": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf", ".html": "text/html; charset=utf-8" };
const paginas = new Map();
const servidor = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split("?")[0]);
  if (paginas.has(u)) { r.writeHead(200, { "Content-Type": tipos[".html"] }); return r.end(paginas.get(u)); }
  let f = null;
  if (u.startsWith("/fa/") && FA) f = path.join(FA, u.slice(4));
  else if (u.startsWith(`/${prefijo}`)) f = path.join(RAIZ, u.slice(prefijo.length + 1));
  else if (fs.existsSync(path.join(RAIZ, u))) f = path.join(RAIZ, u);
  if (f && fs.existsSync(f) && fs.statSync(f).isFile()) { r.writeHead(200, { "Content-Type": tipos[path.extname(f).toLowerCase()] ?? "application/octet-stream" }); return fs.createReadStream(f).pipe(r); }
  if (/\.(svg|png|jpe?g|webp)$/i.test(u)) { r.writeHead(200, { "Content-Type": "image/svg+xml" }); return r.end(icono); }
  r.writeHead(404); r.end();
}).listen(0);
const puerto = servidor.address().port;

const chrome = [process.env.CHROME, "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].filter(Boolean).find(p => fs.existsSync(p));
const navegador = await chromium.launch(chrome ? { executablePath: chrome } : {});
const pagina = await navegador.newPage({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: config.escala ?? 1 });
const destino = path.join(RAIZ, config.carpeta ?? "docs/capturas");
fs.mkdirSync(destino, { recursive: true });
for (const [i, c] of capturas.entries()) {
  if (solo.length && !solo.includes(c.nombre)) continue;
  const ruta = `/_captura/${c.nombre}.html`;
  paginas.set(ruta, marco(c, i).replaceAll(`"${prefijo}`, `"/${prefijo}`).replaceAll(`'${prefijo}`, `'/${prefijo}`).replaceAll(`(${prefijo}`, `(/${prefijo}`).replaceAll(`url("icons/`, `url("/icons/`).replaceAll(`src="icons/`, `src="/icons/`));
  await pagina.goto(`http://localhost:${puerto}${ruta}`);
  await pagina.evaluate(() => document.fonts.ready);
  await pagina.waitForTimeout(c.espera ?? 500);
  if (c.antesDeCapturar) await pagina.evaluate(c.antesDeCapturar);
  const ext = c.formato ?? config.formato ?? "webp";
  const archivo = path.join(destino, `${c.nombre}.${ext}`);
  const png = ext === "webp" ? `${archivo}.png` : archivo;
  await pagina.locator("body").screenshot({ path: png, type: ext === "jpg" ? "jpeg" : "png", quality: ext === "jpg" ? 88 : undefined });
  if (ext === "webp") { execFileSync("python3", ["-c", "import sys;from PIL import Image;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],'WEBP',quality=86);import os;os.remove(sys.argv[1])", png, archivo]); }
  console.log("captura:", path.relative(RAIZ, archivo));
}
await navegador.close();
servidor.close();
process.exit(0); // algunos sistemas dejan temporizadores en marcha
