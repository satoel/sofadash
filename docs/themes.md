# Sistema de temas

Un tema cambia el aspecto **y el layout** de Sofadash. Los hace el usuario o la comunidad, se instalan desde GitHub, una URL o un QR, y se cambian en vivo desde Ajustes › Apariencia y temas. El tema por defecto, **Sofadash**, es el primer tema construido con este mismo sistema: ninguna pantalla tiene su layout escrito a mano en el código.

## Principios

- **Un tema son datos, no código.** JSON + CSS + imágenes y fuentes. Nunca se ejecuta JavaScript de un tema: Sofadash guarda el token de Home Assistant, y un tema con JS podría leerlo y mandarlo afuera.
- **El layout es declarativo.** El tema arma cada pantalla combinando widgets del catálogo de Sofadash. Sofadash dibuja, maneja el foco y habla con la tele y con Home Assistant.
- **El foco funciona con cualquier layout.** La navegación espacial calcula a dónde ir según la geometría real de los elementos enfocables, no según el orden en el layout.
- **Seguro para la tele.** Un tema roto o pesado no puede dejar a nadie sin launcher: hay validación al instalar, límites de tamaño y vuelta automática al tema Sofadash si falla.

## Estructura de un tema

```
mi-tema/
  theme.json          manifiesto (obligatorio)
  tokens.json         colores, tipografía, espacios, radios, foco y movimiento
  layouts/
    home.json         Inicio (obligatorio)
    house.json        Casa (opcional: si falta, se usa el de Sofadash)
    ambient.json      Modo ambiente (opcional)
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
  "description": "Póster grande de lo último que viste y un dock abajo",
  "sofadashApi": "^1.0",
  "tokens": "tokens.json",
  "layouts": { "home": "layouts/home.json", "house": "layouts/house.json" },
  "styles": ["theme.css"],
  "preview": "preview.png",
  "settings": [
    { "id": "accent", "label": "Acento", "type": "color", "default": "#F5B95B", "options": ["#F5B95B", "#7CC4FF", "#8FD9A8", "#F28CB1"], "token": "color.accent" },
    { "id": "density", "label": "Densidad", "type": "enum", "default": "comoda", "options": ["comoda", "compacta"] }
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

### Layouts declarativos

Un layout es un árbol de contenedores y widgets:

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

Límites: profundidad máxima 8, hasta 60 nodos por layout. El Inicio tiene que incluir el widget `keyhints`, que es la entrada a Ajustes: sin él no se podría cambiar de tema.

## Catálogo de widgets (API de temas 1.0)

| Widget | Qué muestra | Variantes |
|---|---|---|
| `clock` | Hora, saludo y fecha | `large`, `compact`, `ambient` |
| `weather` | Clima desde la entidad `weather` de Home Assistant | `compact`, `detailed` |
| `ha.status` | Conexión con Home Assistant y resumen ("3 luces encendidas") | `chips`, `text` |
| `house.summary` | Entidades destacadas | `cards`, `list`, `icons` |
| `house.rooms` | Ambientes y sus entidades (pantalla Casa) | `rail-grid`, `tabs` |
| `scenes` | Escenas y scripts de Home Assistant | `pills`, `cards` |
| `launcher.row` | Las entradas HDMI en una fila y, debajo, las apps fijadas y "Todas las apps" | `tiles`, `icons` |
| `launcher.grid` | Las entradas a la izquierda y las apps en grilla, con desplazamiento vertical. `rows`: filas a la vista (3) | `tiles` (`posters`, pendiente) |
| `hdmi.live` | Una entrada en vivo, suelta (para layouts que la quieren grande) | `tile`, `hero` |
| `tizenbrew.modules` | Módulos de TizenBrew | `tiles`, `list` |
| `nowplaying` | Lo que suena (Spotify u otro `media_player`) | `bar`, `card` |
| `cameras` | Una o varias cámaras | `single`, `grid` |
| `keyhints` | Ayuda de uso y acceso a Ajustes | `bar` |

Reglas de los widgets:

- Cada widget declara de qué función depende (`requires`). Si esa función está apagada (por ejemplo, Home Assistant o una de sus funciones, ver `docs/home-assistant.md`), el widget no se dibuja, y un contenedor que queda vacío tampoco. Ningún tema puede dejar huecos.
- Cada widget define sus elementos enfocables y su acción con OK. El tema no puede cambiar comportamientos, solo cuáles widgets hay, dónde y cómo se ven.
- Las tarjetas HDMI dentro de `launcher.*` o `hdmi.live` siguen las reglas de `docs/hdmi.md`: la imagen en vivo es un rectángulo sin escala ni esquinas redondeadas.
- Clases CSS estables para que `theme.css` pueda ajustar: `.w-<widget>`, `.v-<variante>`, `.is-focused`, `.is-on` (algo encendido), `.is-live`, y las de las tarjetas: `.tile`, `.tile__icon`, `.tile__name`, `.source`.
- Los avisos no son un widget del layout: son una capa propia de Sofadash. El tema solo les da estilo con los tokens `notification.*` (fondo, borde, radio, sombra). Tamaño, posición, transparencia y duración los elige el usuario en Ajustes › Avisos.
- Un widget nuevo en Sofadash es un cambio **minor** de la API de temas; cambiar o sacar uno es **major**.

## `theme.css`

- Al instalar se le agrega el prefijo `[data-theme="<id>"]` a cada regla: no puede tocar otros temas ni Ajustes. Solo se usan las reglas comunes y las de `@media`; el resto (`@keyframes`, `@font-face`) se descarta.
- Prohibido: `@import`, `url()` (hasta que los temas puedan traer `assets/`), `position: fixed`, `!important` y los escapes con `\`. El validador rechaza el tema y dice por qué.
- Las reglas de Chromium M69 aplican igual: sin `backdrop-filter`, sin `gap` en flexbox, solo animar `transform` y `opacity`.

## Instalar, actualizar y cambiar

- **Fuentes:** GitHub (`usuario/repo@tag`, servido por jsDelivr), una URL a un `.zip`, o un QR que abre la página de vinculación en el celular para pegar la URL.
- **Validación al instalar:** esquema de `theme.json`, `sofadashApi` compatible, layouts dentro de los límites, widgets existentes, CSS permitido, tamaño total de 2 MB o menos.
- **Guardado:** el tema queda guardado en la tele. Abre sin internet y no se vuelve a bajar en cada arranque.
- **Cambio en vivo:** cambiar de tema no reinicia la app. Se reemplazan tokens, CSS y layouts, y el foco vuelve al primer elemento del Inicio.
- **Seguro:** si un tema tira error al dibujar, Sofadash vuelve al tema Sofadash y avisa. La secuencia ↓ ↓ ↑ ↑ → ← → ← vuelve al tema Sofadash en cualquier momento. Reemplaza a mantener Back 5 segundos: en el Inicio, Back cierra Sofadash apenas se aprieta.
- **Actualizaciones:** Ajustes muestra si hay versión nueva de un tema instalado desde GitHub. No se actualiza solo.

## Temas incluidos

1. **Sofadash** (`sofadash.default`): el diseño de `design/screens/`. Filas: reloj y clima, Casa, escenas, "Entradas y apps".
2. **Grilla** (`sofadash.grid`): grilla de tarjetas grandes. Existe para demostrar que el sistema cambia el layout de verdad.

Las tarjetas "Cine" y "Ambient" del diseño de Ajustes son ejemplos de temas de la comunidad. No se construyen en la fase 1.

## Herramientas para autores (fase 3)

- `npx sofadash-theme validate`: corre el mismo validador que la tele.
- `npm run dev -- --theme ./mi-tema`: el tema en el navegador con la plataforma `mock`.
- `npm run shots -- --theme ./mi-tema`: capturas 1920×1080 de cada pantalla.
- Plantilla de repositorio en GitHub con un tema de ejemplo y su `preview.png`.
