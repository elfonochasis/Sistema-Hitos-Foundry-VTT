/**
 * Pruebas automáticas para el módulo Quench (https://github.com/Ethaks/FVTT-Quench).
 * Con Quench activo aparece un botón en la barra lateral que las ejecuta dentro de Foundry.
 * Las pruebas que crean documentos los borran al terminar.
 */
import * as Dice from "./dice/dice.mjs";
import { GAMES, currentGame } from "./config/games.mjs";

export function registerTests() {
  Hooks.on("quenchReady", quench => {
    quench.registerBatch("hitos.dados", context => {
      const { describe, it, assert } = context;
      describe("Escalera de daño", () => {
        it("sube y baja niveles", () => {
          assert.equal(Dice.shiftDamage("C", 1), "M");
          assert.equal(Dice.shiftDamage("M", -1), "C");
          assert.equal(Dice.shiftDamage("mCM", 1), "mCM+1d");
          assert.equal(Dice.shiftDamage("mCM+2d", -2), "mCM");
          assert.equal(Dice.shiftDamage("m", -5), "0");
        });
        it("reconoce primero las combinaciones largas", () => {
          assert.equal(Dice.shiftDamage("mM", 1), "CM");
          assert.equal(Dice.shiftDamage("CM", -1), "mM");
        });
      });
      describe("Evaluación del daño", () => {
        it("suma los dados indicados", async () => {
          assert.equal((await Dice.evalDamage("m", [2, 5, 9])).total, 2);
          assert.equal((await Dice.evalDamage("CM", [2, 5, 9])).total, 14);
          assert.equal((await Dice.evalDamage("mCM", [2, 5, 9])).total, 16);
        });
        it("usa el dado M forzado por un aspecto", async () => {
          assert.equal((await Dice.evalDamage("M", [2, 5, 9], { M: 10 })).total, 10);
        });
      });
      describe("Críticos y pifias", () => {
        it("dos dieces son crítico doble", () => {
          const c = Dice.critInfo([10, 10, 3]);
          if (game.settings.get("hitos", "realisticCrits")) assert.isFalse(c.critical);
          else { assert.isTrue(c.critical); assert.equal(c.multiplier, 2); }
        });
        it("tres unos son pifia", () => assert.isTrue(Dice.critInfo([1, 1, 1]).fumble));
      });
      describe("Terror", () => {
        it("detecta el nivel en un texto", () => {
          assert.equal(Dice.parseTerror("Miedo (media, m/M)."), "miedo");
          assert.equal(Dice.parseTerror("Pánico (difícil, C/CM)."), "panico");
          assert.isNull(Dice.parseTerror("nada"));
        });
        it("estupor es dificultad media con 1/m", () => {
          const e = CONFIG.HITOS.terror.estupor;
          assert.equal(e.dif, 15); assert.equal(e.menor, "1"); assert.equal(e.mayor, "m");
        });
      });
    }, { displayName: "Hitos: dados y daño" });

    quench.registerBatch("hitos.documentos", context => {
      const { describe, it, assert, before, after } = context;
      let actor;
      describe("Personaje", () => {
        before(async () => {
          actor = await Actor.implementation.create({ name: "Prueba Quench", type: "character", system: {
            atributos: { for: { value: 4 }, ref: { value: 5 }, vol: { value: 3 }, int: { value: 6 } }
          } }, { renderSheet: false });
        });
        after(async () => actor?.delete());
        it("calcula las puntuaciones derivadas", () => {
          if (currentGame().engine !== "classic") return;
          assert.isAbove(actor.system.resistencia.max, 0);
          assert.isAbove(actor.system.defensa.normal, 0);
        });
        it("aplica daño y cambia de estado", async () => {
          if (currentGame().engine !== "classic") return;
          await actor.applyDamage(actor.system.resistencia.max, { ignoreArmor: true });
          assert.isAtLeast(actor.system.resistencia.value, 1);
        });
        it("añade estados sin duplicarlos", async () => {
          await actor.addEstado("Prueba");
          await actor.addEstado("Prueba");
          assert.equal(actor.system.estados.filter(e => e.nombre === "Prueba").length, 1);
        });
        it("gasta usos de un objeto", async () => {
          const [item] = await actor.createEmbeddedDocuments("Item", [{ name: "Pistola", type: "weapon", system: { usos: { value: 1, max: 6 } } }]);
          assert.isTrue(await item.spendUse());
          assert.equal(item.system.usos.value, 0);
          assert.isFalse(await item.spendUse());
        });
        it("deduce el precio numérico del texto", async () => {
          const [item] = await actor.createEmbeddedDocuments("Item", [{ name: "Cuerda", type: "item", system: { price: "1.200 créditos" } }]);
          assert.equal(item.system.precioNum, 1200);
        });
      });
    }, { displayName: "Hitos: documentos" });

    quench.registerBatch("hitos.juegos", context => {
      const { it, assert } = context;
      it("todos los juegos tienen tema y habilidades", () => {
        for (const [id, g] of Object.entries(GAMES)) {
          assert.isString(g.theme, id);
          assert.isArray(g.skills, id);
        }
      });
      it("las claves de idioma de los juegos existen", () => {
        for (const g of Object.values(GAMES)) assert.notEqual(game.i18n.localize(g.label), g.label);
      });
    }, { displayName: "Hitos: juegos" });
  });
}
