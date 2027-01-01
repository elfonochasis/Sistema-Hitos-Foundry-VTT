# Efectos activos

Implantes, razas y pociones de los compendios traen **efectos activos** que modifican las puntuaciones automáticamente. Los efectos de armas y armaduras solo cuentan si están **equipadas**; los de las pociones se aplican al **consumirlas**, con su duración.

Puedes crear tus propios efectos desde la hoja (pestaña *Equipo*) o desde la hoja del objeto. Claves útiles (modo *Sumar*):

| Clave | Efecto |
|---|---|
| `system.atributos.for.value` (`ref`, `vol`, `int`) | Características. |
| `system.habilidades.combate.value` (`ffisica`, `percepcion`…) | Habilidades. |
| `system.bonos.ataque` | Bonificación a las tiradas de ataque. |
| `system.bonos.defensa` | Defensa. |
| `system.bonos.iniciativa` | Iniciativa. |
| `system.bonos.aguante` / `system.bonos.entereza` | Aguante / Entereza. |
| `system.bonos.resistencia` | Resistencia máxima. |
| `system.bonos.rd` | Reducción de daño. |
| `system.bonos.danioCuerpo` / `system.bonos.danioDistancia` | Bonificación al daño. |
