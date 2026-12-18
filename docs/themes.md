# Sistema de temas

Un **tema** es el aspecto de Sofadash: colores, tipografía, bordes y foco. Un **layout** es dónde va cada cosa en el Inicio. Se eligen por separado (ADR-011). Los temas vienen incluidos o los hace la comunidad, se instalan desde GitHub, una URL o un QR, y se cambian en vivo desde Ajustes › Apariencia y temas. El tema por defecto, **Sofadash**, es el primer tema construido con este mismo sistema: ninguna pantalla tiene su layout escrito a mano en el código.

## Principios

- **Un tema son datos, no código.** JSON + CSS. Nunca se ejecuta JavaScript de un tema: Sofadash guarda el token de Home Assistant, y un tema con JS podría leerlo y mandarlo afuera.
- **El layout es declarativo.** Un layout arma la pantalla combinando widgets del catálogo de Sofadash. Sofadash dibuja, maneja el foco y habla con la tele y con Home Assistant.
- **El foco funciona con cualquier layout.** La navegación espacial calcula a dónde ir según la geometría real de los elementos enfocables, no según el orden en el layout.
- **Seguro para la tele.** Un tema roto o pesado no puede dejar a nadie sin launcher: hay validación al instalar, límites de tamaño y vuelta automática al tema Sofadash si falla.

## Estructura de un tema

```
mi-tema/
  theme.json          manifiesto (obligatorio)
  tokens.json         colores, tipografía, espacios, radios, foco y movimiento
  theme.css           ajustes finos de estilo (opcional)
  assets/             imágenes y fuentes (opcional)
  preview.png         captura para el selector, 640×360
```

### `theme.json`

```json
{
  "id": "satoel.cine",
  "name": "Cine",
  "version": "0.3.0",
  "author": "satoel",
  "description": "Negro de sala de cine con acento dorado",
  "sofadashApi": "^1.0",
  "tokens": "tokens.json",
  "styles": ["theme.css"],
  "preview": "preview.png",
  "settings": [
    { "id": "accent", "label": "Acento", "type": "color", "default": "#F5B95B", "options": ["#F5B95B", "#7CC4FF", "#8FD9A8", "#F28CB1"], "token": "color.accent" }
  ]
}
```

- `id`: `autor.nombre`, en minúsculas. Único.
- `sofadashApi`: rango SemVer de la API de temas que soporta. Sofadash no instala un tema incompatible y lo explica en pantalla.
- `settings`: opciones que el usuario cambia desde Ajustes sin editar el tema. Por ahora hay un solo tipo, `color`, que pisa un token; `enum`, que agrega un atributo `data-*` a la raíz, está pendiente.

### `tokens.json`

Mismos nombres que `design/tokens.json`. Sofadash los convierte en variables CSS en la raíz (`--color-bg`, `--color-accent`, `--radius-card`, etc.). Si falta un token, se usa el del tema Sofadash.

```json
{
  "color": { "bg": "#0B0C0E", "surface": "#15171B", "surfaceFocus": "#1F2227", "text": "#F3F4F6", "textMuted": "#9AA0A8", "accent": "#F5B95B", "ok": "#5CD18B", "alert": "#E5484D" },
  "font": { "family": "'Samsung One UI Sans', sans-serif", "clock": "128px/300", "title": "64px/600", "body": "24px/400", "caption": "20px/400" },
  "space": { "unit": 8, "safeX": 96, "safeY": 54 },
  "radius": { "card": 20, "tile": 24, "pill": 32 },
  "focus": { "scale": 1.06, "ring": "2px solid #F3F4F6", "shadow": "0 16px 40px rgba(0,0,0,.55)" },
  "motion": { "focusMs": 120, "screenMs": 200 }
}
```

Contraste: `text`, `textSoft`, `textMuted` y cada color de acento tienen que dar 4,5:1 o más sobre `bg`, `surface` y `surfaceFocus`. El validador lo mide. `radius.tile` de 32 px o menos: con más, la esquina de la tarjeta corta la imagen en vivo.

### Fondo (`background`)

Una lista de capas SVG en `theme.json`, de atrás para adelante. El tema dice qué dibujo va, dónde y con qué movimiento; Sofadash lo mueve.

```json
"background": { "layers": [
  { "src": "assets/pasto.svg", "left": -140, "top": 820, "width": 2200, "height": 260, "motion": "sway", "seconds": 6 }
] }
```

- Movimientos: `none`, `scroll` y `scroll-back` (se desliza 1920 px sin fin: el dibujo mide 3840 px y se repite cada 1920), `drift` (va y viene), `sway` (se mece desde abajo), `twinkle` (aparece y desaparece).
- `$accent` dentro del SVG toma el color de acento elegido.
- El SVG se muestra como imagen: no puede ejecutar código ni bajar nada.
- Los textos van directo sobre el dibujo: el validador exige 4,5:1 contra cada color `#RRGGBB` del SVG. No mide `$accent`: usarlo con opacidad baja.
- El usuario puede dejarlo animado, quieto o liso. Con una entrada a pantalla completa no se dibuja.

## Layouts

Están en `layouts/`, con `id`, `name` y `home`. Hoy hay dos: **Filas** y **Grilla**. El `home` es un árbol de contenedores y widgets:

```json
{
  "type": "column", "gap": "xl", "padding": "safe",
  "children": [
    { "type": "row", "justify": "between", "children": [
      { "widget": "clock", "variant": "large", "props": { "greeting": true, "date": true } },
      { "type": "column", "align": "end", "children": [
        { "widget": "weather", "variant": "compact" },
        { "widget": "ha.status", "variant": "chips" } ] } ] },
    { "widget": "house.summary", "variant": "cards", "props": { "max": 4, "title": "Casa" } },
    { "widget": "scenes", "variant": "pills" },
    { "widget": "launcher.row", "props": { "title": "Entradas y apps", "sources": ["hdmi", "pinned", "allApps"] } },
    { "type": "spacer" },
    { "widget": "keyhints" }
  ]
}
```

Contenedores: `column`, `row`, `grid` (con `columns`), `stack` (capas superpuestas), `spacer`. Propiedades: `gap`, `padding`, `align`, `justify`, `grow`, `width`, `height`, en tokens (`sm`, `md`, `lg`, `xl`, `safe`) o en px.

`gap` es una propiedad del layout, no CSS: el renderizador la aplica con márgenes, porque Chromium M69 no soporta `gap` en flexbox.

Límites: profundidad máxima 8, hasta 60 nodos por layout. El Inicio tiene que incluir el widget `keyhints`: desde la 0.7.0 dibuja las pestañas de las pantallas, que son la entrada a Ajustes y a las demás pantallas. Sin él no se podría cambiar de tema.

### Layouts de un tema (API 1.1)

Desde la 0.7.0 un tema puede traer hasta 4 layouts propios (ADR-017), en `theme.json`:

```json
"sofadashApi": "^1.1",
"layouts": ["layouts/cartelera.json"]
```

Cada archivo tiene `id` (letras, números, `-` y `_`, hasta 32), `name` (hasta 40) y `home`, con las mismas reglas que los incluidos. Solo puede usar los widgets que Sofadash ya dibuja hoy: `clock`, `weather`, `ha.status`, `house.summary`, `scenes`, `launcher.row`, `launcher.grid` y `keyhints`. Se valida al instalar, al arrancar y en `npm run validate-theme`.

Una vez instalado, el layout aparece como `id-del-tema/id-del-layout` en Ajustes › Apariencia y temas (para el Inicio) y en Ajustes › Pantallas (para una pantalla propia). Si se quita el tema, esas pantallas vuelven al layout Filas o a sus módulos.

### Pantallas propias

En Ajustes › Pantallas se ordenan y se ocultan las pantallas (Inicio no se oculta y Ajustes va siempre al final) y se agregan hasta 6 pantallas propias. Cada una usa un layout (incluido o de un tema) o "Módulos": se eligen los widgets y de 1 a 3 columnas, y Sofadash arma la grilla con las pestañas abajo.

## Catálogo de widgets (API de temas 1.1)

| Widget | Qué muestra | Variantes |
|---|---|---|
| `clock` | Hora, saludo y fecha | `large`, `compact`, `ambient` |
| `weather` | Clima desde la entidad `weather` de Home Assistant | `compact`, `detailed` |
| `ha.status` | Conexión con Home Assistant y resumen ("3 luces encendidas") | `chips`, `text` |
| `house.summary` | Entidades destacadas | `cards`, `grid`, `compact` |
| `house.rooms` | Ambientes y sus entidades (pantalla Casa) | `rail-grid`, `tabs` |
| `scenes` | Escenas y scripts de Home Assistant | `pills`, `cards` |
| `launcher.row` | Las entradas HDMI en una fila y, debajo, las apps fijadas y "Todas las apps" | `tiles`, `icons` |
| `launcher.grid` | Las entradas a la izquierda y las apps en grilla, con desplazamiento vertical. `rows`: filas a la vista (3); `liveWidth`: ancho de la imagen en vivo | `tiles` (`posters`, pendiente) |

`sources` de `launcher.*`, en este orden: `hdmi`, `jellyfin` y `moonlight` (una tarjeta cada uno, solo si están prendidos en Ajustes), `pinned` y `allApps`. Sin `sources`, van todas.
| `hdmi.live` | Una entrada en vivo, suelta (para layouts que la quieren grande) | `tile`, `hero` |
| `tizenbrew.modules` | Módulos de TizenBrew. Pendiente: hoy se muestran como apps en `launcher.*` | `tiles`, `list` |
| `nowplaying` | Lo que suena (Spotify u otro `media_player`) | `bar`, `card` |
| `cameras` | Una o varias cámaras | `single`, `grid` |
| `keyhints` | Ayuda de uso y las pestañas de las pantallas (Ajustes incluida) | `bar` |

Reglas de los widgets:

- Cada widget declara de qué función depende (`requires`). Si esa función está apagada (por ejemplo, Home Assistant o una de sus funciones, ver `docs/home-assistant.md`), el widget no se dibuja, y un contenedor que queda vacío tampoco. Ningún layout puede dejar huecos.
- Cada widget define sus elementos enfocables y su acción con OK. Ni el tema ni el layout pueden cambiar comportamientos.
- Las tarjetas HDMI dentro de `launcher.*` o `hdmi.live` siguen las reglas de `docs/hdmi.md`: la imagen en vivo es un rectángulo sin escala ni esquinas redondeadas.
- Clases CSS estables para que `theme.css` pueda ajustar: `.w-<widget>`, `.v-<variante>`, `.is-focused`, `.is-on` (algo encendido), `.is-live`, y las de las tarjetas: `.tile`, `.tile__icon`, `.tile__name`, `.source`.
- Los avisos no son un widget del layout: son una capa propia de Sofadash. El tema solo les da estilo con los tokens `notification.*` (fondo, borde, radio, sombra). Tamaño, posición, transparencia y duración los elige el usuario en Ajustes › Avisos.
- Un widget nuevo en Sofadash es un cambio **minor** de la API de temas; cambiar o sacar uno es **major**.

## `theme.css`

- Al instalar se le agrega el prefijo `[data-theme="<id>"]` a cada regla: no puede tocar otros temas ni Ajustes. Solo se usan las reglas comunes y las de `@media`; el resto (`@keyframes`, `@font-face`) se descarta.
- Prohibido: `@import`, `url()` (hasta que los temas puedan traer `assets/`), `position: fixed`, `!important` y los escapes con `\`. El validador rechaza el tema y dice por qué.
- Las reglas de Chromium M69 aplican igual: sin `backdrop-filter`, sin `gap` en flexbox, solo animar `transform` y `opacity`.

## Instalar, actualizar y cambiar

Desde la 0.6.0, en Ajustes › Apariencia y temas › Instalar tema (ADR-014).

- **Fuentes:** la dirección se escribe en el celular, con el QR de la pantalla (misma página y mismo PIN que la vinculación de Home Assistant), o en la tele con el teclado. Sirve:
  - `usuario/repo@1.0.0`, con `/carpeta` al final si el tema no está en la raíz. Se baja de jsDelivr (`cdn.jsdelivr.net/gh/…`). Sin `@`, se usa el tag SemVer más nuevo del repo; si no hay tags, hay que poner una versión o una rama.
  - Un enlace de GitHub (`github.com/usuario/repo`, o `…/tree/tag/carpeta`), que se lee igual que lo anterior.
  - Un enlace a un `.zip` (4 MB como máximo). Adentro, el `theme.json` menos profundo marca la raíz del tema.
  - Un enlace a la carpeta donde está `theme.json`, en cualquier servidor que deje leer los archivos desde otra página (CORS).
- **Qué se baja:** solo lo que nombra `theme.json`: `tokens.json`, los CSS de `styles`, los SVG del fondo y los JSON de `layouts`. No se pide nada más, ni `preview.png` (el selector dibuja una muestra con los tokens).
- **Validación al instalar:** el mismo validador para todo, en la tele y en `npm run validate-theme`:
  - `theme.json`: `id` como `autor.nombre` (minúsculas, números y guiones), nombre y autor de 40 caracteres o menos, `version` `x.y.z`, `sofadashApi` compatible con la API de la tele (hoy 1.1.0), rutas dentro del tema (sin `..`), hasta 4 CSS, 6 opciones, 12 capas de fondo y 4 layouts.
  - El autor `sofadash` es de los temas incluidos: un tema de la comunidad no puede usarlo.
  - `tokens.json`: obligatorio, nombres simples, nada que traiga cosas de afuera (`url(`, `@`, `\`, `!important`, `<`, `;`…).
  - Contraste, CSS permitido y fondo, como los temas incluidos.
  - Todo junto, 2 MB o menos.
  - Si algo falla, no se instala nada y la pantalla dice por qué, con los primeros problemas que encontró el validador.
- **Guardado:** el tema queda guardado en la tele (`localStorage`). Abre sin internet y no se vuelve a bajar en cada arranque. Al arrancar se valida otra vez: si una versión nueva de Sofadash es más estricta, el tema se ignora y queda el tema Sofadash.
- **Cambio en vivo:** cambiar de tema no reinicia la app. Se reemplazan los tokens y el CSS.
- **Seguro:** si un tema tira error al dibujar, Sofadash vuelve al tema Sofadash y avisa. La secuencia ↓ ↓ ↑ ↑ → ← → ← vuelve al tema Sofadash y al layout Filas en cualquier momento. Reemplaza a mantener Back 5 segundos: en el Inicio, Back cierra Sofadash apenas se aprieta.
- **Actualizaciones:** con un tema de GitHub elegido, Ajustes ofrece "Buscar una versión nueva". Solo pregunta a jsDelivr cuando se aprieta, nunca solo, y se actualiza si se acepta. Un tema de un `.zip` o de una carpeta se actualiza instalándolo de nuevo.
- **Quitar:** "Quitar el tema", con un segundo OK para confirmar. Vuelve el tema Sofadash; las opciones elegidas de los otros temas quedan.

## Temas incluidos

Todos siguen el sistema visual (`design/screens/05-sistema-visual.png`): fondo oscuro, un solo acento y un foco que se ve desde el sillón.

| Tema | Carpeta | Aspecto |
|---|---|---|
| Sofadash (`sofadash.default`) | `themes/sofadash` | Gris oscuro, acento ámbar. El del diseño |
| Medianoche (`sofadash.midnight`) | `themes/medianoche` | Azul profundo, acento celeste |
| Bosque (`sofadash.forest`) | `themes/bosque` | Verde oscuro, acento lima, bordes muy redondeados |
| Brasa (`sofadash.ember`) | `themes/brasa` | Marrón cálido, acento naranja, bordes más rectos |
| Ciruela (`sofadash.plum`) | `themes/ciruela` | Violeta, acento rosa |
| Ondas (`sofadash.waves`) | `themes/ondas` | Azul noche, con ondas que se deslizan en el color de acento |
| Campo (`sofadash.field`) | `themes/campo` | Un campo de noche, con pasto y espigas que se mecen |
| Contraste (`sofadash.contrast`) | `themes/contraste` | Negro pleno, letra más gruesa, foco más marcado |

Las tarjetas "Cine" y "Ambient" del diseño de Ajustes son ejemplos de temas de la comunidad. No se construyen en la fase 1.

## Herramientas para autores (fase 3)

- Hecho en la 0.6.0:
  - `npm run validate-theme -- ./mi-tema`, desde una copia de este repo: corre el mismo validador que la tele y dice qué arreglar.
  - `examples/tema-cine`: un tema completo para copiar (tokens, CSS, una opción de acento y dos capas de fondo), con los pasos para publicarlo.
- Pendiente:
  - `npx sofadash-theme validate`, sin clonar Sofadash (un paquete en npm).
  - `npm run dev -- --theme ./mi-tema`: el tema en el navegador con la plataforma `mock`.
  - `npm run shots -- --theme ./mi-tema`: capturas 1920×1080 de cada pantalla.
  - Plantilla de repositorio en GitHub con el tema de ejemplo y su `preview.png`.
