# Decisiones (ADR)

Formato corto: contexto, decisión, consecuencias. Una decisión nueva que contradiga otra la reemplaza con un ADR nuevo; la vieja queda marcada como reemplazada.

## ADR-001 · App propia (.wgt) en vez de módulo de TizenBrew

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** la idea original era un módulo de TizenBrew para que cualquiera lo agregue fácil. La sonda en la TU7100 mostró:
  - En un módulo, la página no tiene `tizen`, así que no hay HDMI en vivo.
  - Un módulo baja todo de jsDelivr en cada arranque: DOM listo en 1.443 ms contra 486 a 1.260 ms en la .wgt.
  - TizenBrew se reinicia en modo debug con demoras fijas antes de abrir el módulo.
- **Decisión:** Sofadash es una app `.wgt` que se instala con Apps2Samsung.
- **Consecuencias:**
  - Ganamos acceso completo a `tizen.*`, arranque local y avisos sobre el HDMI.
  - Instalar es un paso más (Developer Mode + Apps2Samsung), pero es el mismo camino que ya usa la comunidad para TizenBrew, Moonlight y Jellyfin.
  - Un "Sofadash Lite" como módulo de TizenBrew (sin HDMI) queda como posibilidad futura, no planificada.

## ADR-002 · Preact + TypeScript + esbuild con target chrome69

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** Chromium M69, CPU modesta y el objetivo de arranque de 3,5 s. React pesa unos 45 KB gzip; Preact unos 4 KB.
- **Decisión:** Preact con hooks, TypeScript estricto, esbuild (bundle y bajada de sintaxis a `chrome69`). Sin framework de CSS.
- **Consecuencias:** build rápido y bundle chico. No hay polyfills automáticos: si algo de la librería estándar no existe en M69, se agrega a mano y se documenta.

## ADR-003 · Navegación espacial con norigin-spatial-navigation

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** los temas cambian el layout. Una navegación por índices (fila, columna) se rompe con cada tema.
- **Decisión:** `@noriginmedia/norigin-spatial-navigation`, que calcula el siguiente foco por geometría. Es la que usa TizenBrew en estas mismas teles.
- **Consecuencias:** los temas no declaran el orden del foco. Cada widget declara sus zonas enfocables y, si hace falta, sus límites (`isFocusBoundary`).

## ADR-004 · Temas declarativos, sin JavaScript

- **Fecha:** 2026-12-09. **Estado:** aceptada. Reemplazada en parte por ADR-011.
- **Contexto:** Se quieren temas de la comunidad que cambien interfaz y layout. Sofadash guarda el token de Home Assistant, que da control total de la casa.
- **Decisión:** un tema es tokens + layouts JSON (árbol de widgets del catálogo) + CSS acotado + assets. No se ejecuta JS de terceros. Detalle en `docs/themes.md`.
- **Consecuencias:**
  - Un tema no puede inventar comportamientos nuevos. Para eso se agrega un widget a Sofadash (minor de la API de temas).
  - Más trabajo inicial: el tema por defecto también se construye con el sistema.
  - Si la comunidad pide más poder, se evalúa un ADR de widgets de terceros en un iframe aislado sin acceso al token.

## ADR-005 · Primero lo guardado, después se actualiza

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** `getAppsInfo()` tarda de 2,6 a 3,7 s en la TU7100; la conexión con Home Assistant, de 0,3 a 1 s. No existe la precarga de apps en teles 2019 o posteriores.
- **Decisión:** el Inicio se pinta con lo guardado en `localStorage` (apps, entidades, tema, foco). Apps y Home Assistant se actualizan de fondo y se reemplazan sin mover el foco.
- **Consecuencias:** la primera apertura después de instalar muestra una pantalla de carga breve. Las siguientes se ven al instante. Hay que manejar datos viejos (por ejemplo, una app desinstalada): se marca y se quita al llegar la lista nueva.

## ADR-006 · HDMI con dos modos, overlay por defecto

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:**
  - Se quieren los avisos de Home Assistant sobre cualquier entrada HDMI.
  - La sonda mostró que con el video detrás de la página (`'BEHIND'`) los avisos se ven encima.
  - No se percibió lag frente al paso directo, pero la prueba fue subjetiva.
- **Decisión:** dos modos en Ajustes: **Con avisos (overlay)**, por defecto, y **HDMI directo** (visor nativo de la tele). Detalle en `docs/hdmi.md`.
- **Consecuencias:**
  - En overlay, las teclas del control van a Sofadash; el dispositivo de la entrada se maneja con su propio control.
  - En directo no hay avisos encima; los prioritarios usan "interrupción" (fase 3).
  - Queda pendiente medir el lag con cámara lenta para decidir si overlay sigue siendo el valor por defecto.

## ADR-007 · Sonido de la vista previa con el mute global y restauración obligatoria

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** Se quiere escuchar la entrada solo con el foco encima. La única herramienta es el mute global de la tele (`tvaudiocontrol`).
- **Decisión:** `AudioService` guarda el estado del usuario y lo restaura en cada salida posible (ver `docs/hdmi.md`).
- **Consecuencias:** si la app se cuelga con el mute puesto, la tele queda silenciada hasta que el usuario aprieta mute. Se mitiga restaurando también en `visibilitychange` y en `pagehide`. Hay que probar en la tele si aparece un ícono de mute.

## ADR-008 · Nombres de entradas puestos por el usuario

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** Se pidió tomar el nombre de la entrada "como hace Samsung". En la TU7100 `editName` llega vacío: Samsung no expone a las apps el nombre que detecta por HDMI-CEC.
- **Decisión:** el usuario nombra cada entrada una vez, con atajos. Si `editName` trae un nombre real en otra tele, se ofrece como sugerencia.
- **Consecuencias:** un paso más la primera vez. Más adelante se puede enriquecer con Home Assistant (integración de PlayStation Network o SmartThings).

## ADR-009 · Home Assistant por WebSocket desde la página

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** la .wgt tiene `<access origin="*">`, así que puede abrir el WebSocket a Home Assistant en la red local.
- **Decisión:** `home-assistant-js-websocket` con token de larga duración y `subscribe_entities`. El servicio Node de la .wgt se usa solo para la vinculación por QR (servidor HTTP temporal) y, más adelante, para traer Sofadash al frente.
- **Consecuencias:** sin servicio para lo básico. El servicio resultó correr en Node 4.4 (ver `docs/platform-notes.md`). Desde la 0.6.1 también abre su propio WebSocket a Home Assistant mientras la página duerme en HDMI directo (ADR-015).

## ADR-010 · Clima desde Open-Meteo, sin depender de Home Assistant

- **Fecha:** 2026-12-09. **Estado:** aceptada.
- **Contexto:** Se pidió ver la temperatura de su ciudad en el Inicio. El clima estaba previsto solo desde una entidad `weather` de Home Assistant (fase 2), y Home Assistant es opcional.
- **Decisión:** el clima sale de [Open-Meteo](https://open-meteo.com) (gratis para uso no comercial, sin cuenta ni clave, CC BY 4.0). El usuario elige la ciudad en Ajustes › Reloj y clima.
- **Consecuencias:**
  - Cambia RNF-11: con una ciudad elegida, la tele le manda a Open-Meteo sus coordenadas redondeadas a 1 km, cada 15 minutos y solo con Sofadash en pantalla. Sin ciudad o con el clima apagado no sale nada.
  - La licencia pide mencionar la fuente: se ve en Ajustes.
  - El widget `weather` se muestra si hay un dato de menos de 3 horas, haya o no Home Assistant. En la fase 2 hay que decidir si la entidad de Home Assistant, cuando existe, reemplaza a la ciudad.

## ADR-011 · El tema es el aspecto; el layout va aparte

- **Fecha:** 2026-12-10. **Estado:** aceptada. Reemplaza en parte a ADR-004: un tema ya no trae layouts.
- **Contexto:** en la 0.3.4 "Grilla" era un tema, así que para usar la grilla había que aceptar sus colores. Se pidió no confundir los temas con el layout.
- **Decisión:** un tema son colores, tipografía, bordes y foco (`themes/`). Un layout es qué widgets hay y dónde (`layouts/`). Se eligen por separado en Ajustes › Apariencia y temas, y todos los temas andan con todos los layouts.
- **Consecuencias:**
  - El tamaño de la imagen en vivo es del layout, no del tema.
  - Queda por decidir en la fase 3 si la comunidad puede compartir layouts además de temas.
  - Lo demás de ADR-004 sigue: sin JavaScript, datos validados, CSS acotado.

## ADR-012 · Textos en varios idiomas, con el español como clave

- **Fecha:** 2026-12-10. **Estado:** aceptada.
- **Contexto:** Se pidió la interfaz en inglés, chino, japonés, alemán y ruso. Estaba prevista para la 1.0.
- **Decisión:** `t('Todas las apps')`: el texto en español es la clave, y cada idioma es un archivo en `app/src/i18n/`. TypeScript no compila si a un idioma le falta un texto. Sin librería.
- **Consecuencias:**
  - El código se lee igual que antes, y el español no se traduce dos veces.
  - Cambiar un texto en español obliga a tocar los otros cinco idiomas.
  - Las tablas fuera de los componentes guardan el texto sin traducir (`Text`) y lo pasan por `t()` al dibujar: si no, no cambiarían con el idioma.
  - Chino y japonés usan las fuentes de la tele. El ruso suma unos 40 KB de fuente a la `.wgt`.
  - La primera vez se usa el idioma de la tele, o inglés si no está. Quien ya usaba Sofadash sigue en español.

## ADR-013 · Jellyfin y Moonlight, opcionales y sin servidor propio

- **Fecha:** 2026-12-18. **Estado:** aceptada, a probar en la tele.
- **Contexto:** se pidió sumar Jellyfin y Moonlight como opcionales del panel. La app de Jellyfin para Tizen no abre un título cuando se le pide. Moonlight para Tizen (Ndriqim Lahu, 1.15 o más nueva) abre un juego con el mismo pedido que manda Smart Hub (`eden_resume` con `PAYLOAD`), pero necesita el id que Sunshine le da a cada juego. La API de Sunshine que lista los juegos está en HTTPS con certificado propio y pide la contraseña del administrador.
- **Decisión:**
  - Jellyfin desde la página, con el token del usuario (Quick Connect o usuario y contraseña, que no se guarda). Se reproduce en un `<video>` propio: primero el archivo tal cual y, si la tele no puede, HLS en H.264 y AAC estéreo. El progreso se le avisa a Jellyfin. La app de Jellyfin queda a un OK largo.
  - Los juegos los lee el servicio Node de la `.wgt`, que sí puede aceptar el certificado de Sunshine, una sola vez y con la contraseña que se escribe en ese momento. Calcula los ids como Sunshine (CRC32 del nombre y del SHA-256 de la portada) y guarda solo nombres, ids y portadas achicadas. Si un id no coincide, Moonlight muestra la lista de la PC.
  - Si la PC está prendida se sabe por `serverinfo` (puerto 47989, sin emparejar). Para prenderla se usa una entidad de Home Assistant que elige el usuario.
- **Consecuencias:**
  - Nada de esto se carga ni hace pedidos con las dos cosas apagadas, que es como vienen.
  - Con versiones viejas de Sunshine sin `/api/covers`, los ids pueden no coincidir.
  - Mientras suena el reproductor, la vista previa del HDMI se suspende.

## ADR-014 · Temas de la comunidad: por jsDelivr, validados y guardados en la tele

- **Fecha:** 2026-12-18. **Estado:** aceptada, a probar en la tele.
- **Contexto:** RF-19 pide instalar temas desde GitHub, una URL o un QR. La API de GitHub limita los pedidos sin cuenta y `raw.githubusercontent.com` no siempre deja leer desde otra página. Chromium M69 no descomprime `.zip` por su cuenta. Un tema es solo datos (ADR-004, ADR-011), pero llega de alguien que no conocemos.
- **Decisión:**
  - GitHub a través de jsDelivr: los archivos de `cdn.jsdelivr.net/gh/usuario/repo@ref/` y, sin `@`, el tag SemVer más nuevo según `data.jsdelivr.com`. Se guarda el tag instalado, nunca una rama que cambie sola.
  - `.zip` con fflate (solo `unzipSync`, unos 6 KB). Del zip solo se leen JSON, CSS y SVG.
  - La dirección llega por la página del servicio de la tele (la misma de Home Assistant, con un propósito `theme`), o se escribe con el control.
  - El mismo validador para los temas incluidos, los instalados y `npm run validate-theme`, con más reglas para los de afuera: `tokens.json` sin cosas que traigan contenido, rutas sin `..`, 2 MB en total y el autor `sofadash` reservado.
  - Se guardan en `localStorage` ya validados y se vuelven a validar al arrancar.
  - Buscar versiones nuevas solo cuando el usuario lo pide.
- **Consecuencias:**
  - RNF-11: instalar o buscar versiones le pide a jsDelivr (o al servidor del enlace) el repo y los archivos del tema. Nada más, y solo cuando el usuario lo hace.
  - Un tema de una carpeta en otro servidor necesita CORS; GitHub por jsDelivr no.
  - Si `localStorage` se llena, el tema no se instala y se avisa.
  - El selector todavía no usa `preview.png`: dibuja una muestra con los tokens.
  - La `.wgt` quedó en 148 KB comprimida, cerca del límite de 150 KB: la próxima versión tiene poco margen.

## ADR-015 · Avisos en HDMI directo: el servicio mira la casa y trae Sofadash al frente

- **Fecha:** 2026-12-18. **Estado:** aceptada, a probar en la tele.
- **Contexto:** RF-18. En modo directo Sofadash sale de pantalla y la página queda dormida (`background-support="disable"`), así que su WebSocket a Home Assistant no avisa de nada. El servicio de la `.wgt` sigue corriendo, pero en Node 4.4, sin WebSocket propio ni paquetes.
- **Decisión:**
  - La página arma la vigilancia justo antes de pasar la entrada, con lo mínimo: dirección, token, timbre, alarma y el evento `sofadash_notify`. No se guarda en el servicio nada más que en memoria.
  - Un cliente WebSocket escrito a mano en el servicio (RFC 6455, en ES5), sin dependencias, para no sumar peso ni algo que no corra en Node 4.4.
  - Solo interrumpen el timbre, la alarma y `priority: high`. El resto espera a que el usuario vuelva.
  - El servicio trae Sofadash con `tizen.application.launch` y guarda el aviso; la página lo pide una vez al volver. Deja de mirar con el primer aviso, al volver a Sofadash o a las 12 horas.
  - La pantalla de interrupción reusa la de la cámara y la vista en vivo del HDMI en un recuadro.
- **Consecuencias:**
  - El token de Home Assistant pasa de la página al servicio por `127.0.0.1` (solo pedidos de la misma tele) y vive en memoria mientras mira.
  - Mientras mira, el servicio no se cierra solo como después de vincular.
  - Falta probar en la TU7100 que el servicio pueda abrir la app desde atrás del visor y que siga vivo mientras tanto. Si no puede, RF-18 queda para la 1.1 con otra idea (por ejemplo, el overlay).
  - La `.wgt` quedó en 149,8 KB comprimida: la próxima versión tiene que sacar algo antes de sumar.

## ADR-016 · Las funciones de lodash que usa la navegación, escritas en el repo

- **Fecha:** 2026-12-18. **Estado:** aceptada.
- **Contexto:** RNF-04 pone 150 KB comprimidos de límite y la 0.6.1 quedó en 149,8 KB. La navegación espacial (ADR-003) trae `lodash-es` entero para usar una docena de funciones chicas: casi 9 KB comprimidos.
- **Decisión:** el build y las pruebas cambian `lodash-es` por `app/src/navigation/lodash.ts`, con solo las funciones que usa la librería. `sortBy` es estable a propósito, porque el `sort` de Chromium 69 no lo es; `debounce` y `throttle` hacen solo lo que la librería les pide (al final y al principio, con `cancel`).
- **Consecuencias:**
  - El paquete bajó a 141 KB antes de sumar el modo ambiente.
  - Al actualizar `@noriginmedia/norigin-spatial-navigation` hay que revisar qué importa de `lodash-es`: si pide una función que falta, el build falla en vez de fallar en la tele.
  - Tiene sus pruebas en `lodash.test.ts`.

## ADR-017 · Interfaz modular: pantallas laterales, pestañas y layouts por pantalla

- **Fecha:** 2026-12-18. **Estado:** aceptada, a probar en la tele.
- **Contexto:**
  - Se pidió recorrer pantallas con izquierda y derecha, con flechas semitransparentes en los bordes, que los botones de abajo (Casa, Ajustes) sean pestañas, que cada pantalla tenga su layout y poder agregar pantallas.
  - Dentro de cada pantalla, izquierda y derecha ya mueven el foco entre tarjetas.
  - La 0.6.2 pesa 141,9 de 150 KB (RNF-04): queda poco lugar.
- **Decisión:**
  - **Una sola lista.** Las pantallas laterales y las pestañas son lo mismo: una pestaña es una pantalla y la marcada dice dónde estás. La lista tiene Inicio, Apps, Casa, Jellyfin, Juegos y las pantallas propias, en el orden que elija el usuario, y Ajustes siempre al final, sin moverse.
  - **Orden de fábrica:** Apps, Jellyfin, Inicio, Casa, Juegos, Ajustes. Inicio queda en el medio. Jellyfin, Juegos y Casa aparecen solo si están prendidos, como hasta ahora.
  - **Cambiar de pantalla:** con ← o → solo cuando el foco ya está en el borde, es decir, cuando la navegación espacial no encuentra otra tarjeta hacia ese lado. Con OK en una pestaña, y el foco se queda en las pestañas. Back en cualquier pantalla de la lista vuelve al Inicio, y en el Inicio cierra Sofadash, como antes.
  - **Cómo se detecta el borde:** sin escuchar teclas aparte. La pantalla es un límite de foco solo hacia arriba y deja salir ←, → y ↓ hacia un grupo `deck` que la envuelve. Ese grupo decide con el `nextFocusResolver` de norigin: ← y → cambian de pantalla; ↓ baja a las pestañas cuando la pantalla no las tiene adentro.
  - **Flechas:** a los costados, a media altura, semitransparentes y con el nombre de la pantalla de al lado. Solo aparecen si hay una pantalla para ese lado. No toman el foco.
  - **Dónde van las pestañas:** en las pantallas con layout (Inicio y las propias), en el widget `keyhints`, donde lo puso el layout. En Apps, Casa, Jellyfin, Juegos y Ajustes, en una barra abajo, en el mismo lugar que el pie del Inicio.
  - **Pantallas propias** (hasta 6), en Ajustes › Pantallas: nombre, y o bien un layout (Filas, Grilla o uno que traiga un tema) o bien una grilla de módulos de 1 a 3 columnas. Los módulos son widgets del catálogo con una configuración fija (reloj, clima, casa, escenas, estado de la casa, entradas, apps, Jellyfin y juegos). Los anchos (filas de tarjetas) van solos en su fila. Cada módulo una sola vez por pantalla, porque las tarjetas repetidas tendrían el mismo id de foco.
  - **Temas:** `theme.json` puede traer `layouts` (hasta 4 archivos con la misma forma que `layouts/*.json`). Se validan con las mismas reglas que los layouts incluidos, en la tele y en `npm run validate-theme`. Aparecen para elegir en el Inicio y en las pantallas propias, con el nombre del tema. Elegir el tema no cambia el layout: siguen yendo por separado (ADR-011). La API de temas pasa a 1.1.0 (algo nuevo y opcional).
  - **Peso:** sin dependencias nuevas. Las pantallas existentes no cambian por dentro: el `deck` las envuelve.
- **Consecuencias:**
  - Se cierra lo que ADR-011 dejaba pendiente: la comunidad puede compartir layouts, dentro de un tema.
  - El Inicio pierde los botones Casa y Ajustes del pie: ahora son pestañas, con todas las demás pantallas.
  - Apps, Casa, Jellyfin, Juegos y Ajustes quedan 72 px más bajas para dejar lugar a la barra.
  - La configuración suma `screens` (orden, ocultas y propias). No cambia `configVersion`: lo que falta se completa con lo de fábrica.
  - Si se quita el tema que traía el layout de una pantalla, esa pantalla vuelve a Filas (el Inicio) o a sus módulos (las propias).
  - Riesgo: pasar de pantalla monta la pantalla nueva entera. En la TU7100 hay que medir que no tarde (RNF-02). Si tarda, se puede mantener montadas las de al lado.
