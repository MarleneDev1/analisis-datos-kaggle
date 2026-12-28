# Ónfalo, oráculo de sueños

Escribes un sueño y la app lo lee como mito: reconoce sus símbolos, los cruza con arquetipos (Jung) y con mitos de muchas culturas, y te da material para convertirlo en relato. El nombre viene del *ónfalo*, la piedra de Delfos que marcaba el ombligo del mundo.

Es un juego simbólico y narrativo, no una interpretación clínica.

## Abrirla

No necesita instalación ni servidor: abre `index.html` en el navegador. Con GitHub Pages queda en `/onfalo/`.

## Pantallas

- **Oráculo**: escribir el sueño y su ánimo. El mandala reúne los símbolos mientras escribes.
- **Lectura**: símbolos (se pueden quitar y añadir), arquetipos, mitos relacionados y una pregunta.
- **Historia**: editor con comienzos generados y giros para seguir el relato.
- **Sueños**: historial con un mandala por sueño y los símbolos que se repiten.
- **Biblioteca**: 34 símbolos, 12 arquetipos y 56 mitos, con búsqueda.

## Archivos

| Archivo | Qué contiene |
| --- | --- |
| `saber.js` | Símbolos, arquetipos, mitos, tonos y ejemplos. Para ampliar la app, añade entradas aquí. |
| `motor.js` | Detección de símbolos, interpretación, comienzos de relato y dibujo del mandala. |
| `almacen.js` | Guardado: en la cuenta si se abre como artefacto de claude.ai; si no, en el navegador. |
| `app.js`, `style.css`, `index.html` | Pantallas y estilo. |

## Límites de esta versión

La lectura funciona con listas de palabras y reglas, sin inteligencia artificial: no entiende contexto, negaciones ni ironía. Los mitos están resumidos y conviene contrastarlos con fuentes antes de citarlos.
