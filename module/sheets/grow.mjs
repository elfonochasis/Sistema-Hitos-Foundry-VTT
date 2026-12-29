/**
 * Campos de texto de una sola línea lógica que crecen hacia abajo en lugar de cortarse.
 * En las plantillas son <textarea class="hitos-grow" rows="1">. Con `field-sizing: content`
 * el navegador ya los ajusta; si no lo admite, se ajustan aquí. Intro no crea saltos de línea:
 * guarda el campo, como haría un <input>.
 */
const NATIVE = globalThis.CSS?.supports?.("field-sizing", "content") ?? false;

function fit(el) {
  if (NATIVE || !el.offsetParent) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight + (el.offsetHeight - el.clientHeight)}px`;
}

export function bindGrowFields(root) {
  const fields = root?.querySelectorAll?.("textarea.hitos-grow") ?? [];
  const observer = NATIVE ? null : new ResizeObserver(entries => entries.forEach(e => fit(e.target)));
  for (const el of fields) {
    if (el.dataset.hitosGrow) continue;
    el.dataset.hitosGrow = "1";
    el.addEventListener("keydown", ev => {
      if (ev.key !== "Enter" || ev.isComposing) return;
      ev.preventDefault();
      el.blur();
    });
    el.addEventListener("input", () => {
      if (/[\r\n]/.test(el.value)) el.value = el.value.replace(/\s*[\r\n]+\s*/g, " ");
      fit(el);
    });
    observer?.observe(el);
    fit(el);
  }
}
