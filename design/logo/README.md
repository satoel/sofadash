# Logo de Sofadash

## Idea

Los tiles del dashboard forman un sofá.

- **Respaldo:** dos tiles, que son el dashboard.
- **Tile encendida (ámbar):** representa el foco del launcher y, a la vez, una luz prendida en casa. Es el único guiño a la domótica. No usa nada de la marca Home Assistant: ni la casa, ni los nodos, ni su azul.
- **Asiento:** una barra horizontal, el "dash" del nombre.
- **Brazos:** dos pastillas verticales que bajan por debajo del asiento. Así la figura se lee como sofá aun a 16 px.

## Geometría (en un lienzo de 256)

| Pieza | x | y | ancho | alto | radio |
|---|---|---|---|---|---|
| Tile izquierda | 68 | 72 | 56 | 56 | 14 |
| Tile encendida | 132 | 72 | 56 | 56 | 14 |
| Asiento | 68 | 136 | 120 | 24 | 12 |
| Brazo izquierdo | 32 | 112 | 28 | 72 | 12 |
| Brazo derecho | 196 | 112 | 28 | 72 | 12 |

- La figura ocupa 192 × 112 (proporción 12:7) y queda centrada en 128,128.
- Todas las piezas están separadas por 8 y las medidas son múltiplos de 4.

## Archivos

| Archivo | Uso |
|---|---|
| `sofadash-mark.svg` | Símbolo a color, fondo transparente, para fondos oscuros |
| `sofadash-mark-sobre-claro.svg` | Símbolo a color para fondos claros (tinta `#111316`, ámbar fuerte `#E59A1F`) |
| `sofadash-mark-mono-blanco.svg` / `-negro.svg` | Versiones de una sola tinta |
| `sofadash-icono-app.svg` / `-512.png` | Ícono cuadrado con fondo redondeado |
| `tizen-icon-512x423.png` / `.svg` | `icon.png` de la `.wgt`: 512 × 423 px, PNG, menos de 300 KB |
| `sofadash-logo-horizontal-*.svg/png` | Logo completo con el nombre (oscuro, claro, transparente) |
| `sofadash-logo-vertical-oscuro.svg/png` | Logo apilado, para splash o README |

## Reglas

**Colores**

| Nombre | Valor | Uso |
|---|---|---|
| Ámbar | `#F5B95B` | Sobre fondo oscuro |
| Ámbar fuerte | `#E59A1F` | Sobre fondo claro |
| Tiza | `#F3F4F6` | La forma, sobre fondo oscuro |
| Noche | `#0B0C0E` | Fondo |

**Uso del símbolo**

- La tile encendida es siempre la de la derecha y es la única de color.
- En la versión de una sola tinta, todas las piezas llevan el mismo color.
- El aire mínimo alrededor es el ancho de un brazo (28 en el lienzo de 256).
- El tamaño mínimo es 16 px.
- No girar, no deformar, no separar las piezas, no agregar sombras ni degradés.

**Nombre**

- Inter Display SemiBold, convertida a curvas en los SVG.
- Se escribe siempre "Sofadash", en una sola palabra y con mayúscula inicial.

## Chequeo contra logos existentes

El chequeo se hizo comparando conceptos, sin copiar ninguno de estos logos.

| Logo | Cómo es | Por qué no se confunde |
|---|---|---|
| Apache CouchDB | Un sofá de silueta continua, dibujado a partir de la curva de una "O", en rojo | El de Sofadash está hecho de bloques separados, con una tile de color distinto |
| Couchbase | Un símbolo en U que puede leerse como sofá | Sofadash descartó la U |
| Home Assistant | Una casa con un elemento de nodos o antena, en azul | No hay casa, ni nodos, ni azul |
| Couchy Launcher (Android TV) | El emoji de sofá de Twemoji, verde con una lámpara, sobre un cielo azul | Estilo y color completamente distintos |
| Homarr, Dashy, Homepage, Plex, Jellyfin, Kodi | Logos que no usan sofá | — |

**Pendiente antes de una publicación comercial:** buscar marcas figurativas registradas en INPI, USPTO y EUIPO, clases 9 y 42.
