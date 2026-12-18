# Notas de plataforma (verificadas)

Todo lo de este archivo se probó en la tele de referencia con **Sofadash Probe 0.1.0 y 0.1.1** (`reference/sofadash-probe/`), salvo lo marcado como "documentado, sin probar".

Tele: Samsung TU7100 (2020), Tizen 5.5, Chromium M69. Pruebas del 8 y 9 de diciembre de 2026.

## Resultados medidos

| Prueba | App propia (.wgt) | Módulo de TizenBrew |
|---|---|---|
| `tizen` disponible en la página | Sí | **No** |
| Ventana de TV (`tizen.tvwindow`) | Sí | No |
| Listar apps (`getAppsInfo`) | 310 a 319 apps, **2.630 a 3.666 ms** | Desde el servicio: 310 apps, 2.947 ms |
| Abrir apps (`tizen.application.launch`) | Sí | Sí, desde el servicio |
| Leer íconos de otras apps por `iconPath` | Sí (`<img src>` con la ruta) | — |
| DOM listo desde la navegación | 486 a 1.260 ms | 1.443 ms (baja todo de jsDelivr) |
| Fuentes HDMI (`VIDEOSOURCE`) | HDMI 1 y HDMI 2, en 164 ms | — |
| Nombre de la entrada (`editName`) | **Vacío** en las dos entradas | — |
| Vista previa HDMI en un recuadro | Sí: 673 ms la primera vez, 75 ms las siguientes | — |
| Paso directo al HDMI (visor nativo) | Sí, igual que desde el menú de fuentes | — |
| HDMI a pantalla completa dentro de la app, con aviso encima | Sí, el aviso se ve sobre el video | — |
| Lag percibido jugando (directo vs. dentro de la app) | **Sin diferencia percibida** (prueba subjetiva) | — |
| Node en el servicio | — | v16.5.0 |

## Sofadash 0.2.0

Se instaló en la TU7100 el 9 de diciembre de 2026 y se confirmó que funciona todo como se esperaba. Confirma que Preact 10, la navegación espacial y el bundle `chrome69` andan en la tele. No se anotaron los tiempos de arranque ni las preguntas puntuales de `docs/tv-checklist.md`.

## Sofadash 0.4.0

Medido en la TU7100 el 10 de diciembre de 2026 con el panel de diagnóstico, con el tema Ondas:

| Qué | Tiempo | Objetivo |
|---|---|---|
| DOM listo | 642 ms | 600 |
| Primer pintado | 1004 ms | 1500 |
| Foco listo | 782 ms | 3500 |
| Entradas | 1003 ms | |
| Lista de apps (34) | 5024 ms | |

- El fondo animado se dibuja bien, con la imagen del HDMI en vivo a la vez.
- `VIDEOSOURCE` trae `signal: null` en las dos entradas: la señal se sabe por estar en `connected` o `disconnected`.
- El User-Agent no nombra a Chrome.
- La app con `tizen:service` se instala y abre. El servicio no respondió (la causa no se vio: la 0.4.0 no mostraba el error).

## Sofadash 0.4.3 a 0.4.5

Se confirmó el 10 de diciembre de 2026, en la TU7100, que andan la casa a medida, las cámaras y el protector de pantalla. No se anotaron tiempos ni si el protector de Samsung aparece antes.

## Sofadash 0.5.0

Probado en la TU7100 el 10 de diciembre de 2026:

- Las notificaciones de la campanita de Home Assistant llegan con un usuario sin permisos de administrador.
- El evento `sofadash_notify` llega solo con un usuario administrador. Si se le cambia el rol, Sofadash tiene que reconectarse: alcanza con apagar y prender "Usar Home Assistant".
- Se confirmó que andan el sonido, la cámara en el aviso, el timbre y los avisos sobre el HDMI.

## Sofadash 0.5.1

Se confirmó el 13 de diciembre de 2026, en la TU7100, que anda la 0.5.1: la pantalla Casa por ambientes, sus ajustes y el logo nuevo. No se anotaron tiempos, ni si se probó la campanita con cámara con un usuario sin permisos de administrador o la alarma.

## Restricciones del motor web (Chromium M69)

Fuente: [especificaciones del motor web de Samsung](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html).

- JS: compilar con target `chrome69`. Sin `?.` ni `??` en el bundle (llegaron en M80).
- CSS: sin `backdrop-filter` (M76), sin `gap` en flexbox (M84), sin `aspect-ratio` (M88), sin `:focus-visible` (M86). `gap` en grid sí anda.
- `performance.getEntriesByType('paint')` no devuelve nada útil en la tele: medir con `performance.timing` y marcas propias.
- La precarga de Samsung (`prelaunch.support`) no existe desde las teles 2019: no sirve.

## Instalación

- Un `.wgt` **sin firmar** se instala bien con Apps2Samsung › Custom WGT File: el instalador lo firma.
- Para instalar, Developer Mode tiene que tener como Host PC IP la IP de la compu. Después de cambiarla, reiniciar la tele en serio (mantener el botón de encendido).
- TizenBrew, en cambio, necesita Host PC IP `127.0.0.1`.

## `config.xml` mínimo que funcionó

```xml
<widget xmlns:tizen="http://tizen.org/ns/widgets" xmlns="http://www.w3.org/ns/widgets" id="http://sofadash.local/app" version="0.1.0" viewmodes="maximized">
  <access origin="*" subdomains="true"></access>
  <tizen:application id="SofadashTV.Sofadash" package="SofadashTV" required_version="3.0"/>
  <content src="index.html"/>
  <feature name="http://tizen.org/feature/screen.size.all"/>
  <icon src="icon.png"/>
  <name>Sofadash</name>
  <tizen:privilege name="http://tizen.org/privilege/internet"/>
  <tizen:privilege name="http://tizen.org/privilege/application.launch"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.inputdevice"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.window"/>
  <tizen:privilege name="http://tizen.org/privilege/tv.audio"/>
  <tizen:profile name="tv-samsung"/>
  <tizen:setting screen-orientation="landscape" context-menu="disable" background-support="disable" encryption="disable" install-location="auto" hwkey-event="enable"/>
</widget>
```

El ID de paquete son 10 caracteres alfanuméricos. La sonda usó `SofadashP1`; Sofadash usa uno propio (por ejemplo `SofadashTV`).

## Apps instaladas

```js
// Sin permiso especial. Tarda 2,6 a 3,7 s en la TU7100: nunca en el camino del primer pintado.
tizen.application.getAppsInfo(function (list) {
  // list[i]: { id, name, show, iconPath, packageId, categories }
}, onError);
```

**Filtro de sistema** (de 310 apps quedan unas 40 útiles):

- Descartar si `show !== true`, si no tiene `name`, o si el `id` empieza con `org.tizen.`, `com.samsung.`, `adplatform.` u `org.volt.`.
- **Excepción:** mantener aunque tengan ese prefijo las que el nombre identifica como app de usuario: Netflix (`org.tizen.netflix-app`), Internet (`org.tizen.browser`), Prime Video (`org.tizen.primevideo-dummy`, acceso que descarga la app real), YouTube, SmartThings y similares.
- Descartar procesos de fondo de apps de tienda: nombre o `id` que termina en `service` / `Service` (por ejemplo `MoonLightS.service`, `MCmYXNxgcu.DisneyPlusService`).
- Descartar la propia Sofadash.
- IDs de tienda que la guía de debloat marca como de sistema: `ZODRT12q2l.WebAccountExtension`, `aQjWjLsPaO.MultiScreenWebLauncher`, `30IKH0OX8U.*`.
- El usuario siempre puede mostrar lo oculto y ocultar a mano.

IDs vistos en la tele: Moonlight `MoonLightS.MoonlightWasm`, Jellyfin `AprZAARz4r.Jellyfin`, Disney+ `MCmYXNxgcu.DisneyPlus`, Netflix `org.tizen.netflix-app`.

## Abrir apps

```js
tizen.application.launch(appId, onOk, onError);   // requiere privilege application.launch
```

- Un `id` de proceso de fondo (por ejemplo `*.service`) falla con `UnknownError`: es normal.
- **Respaldo:** `POST http://127.0.0.1:8001/api/v2/applications/<appId>` abre la app sin token según reportes del foro de Samsung. Desde la página va con `fetch(url, { method: 'POST', mode: 'no-cors' })` (no se puede leer la respuesta). Documentado, sin confirmar en la TU7100.

## Abrir un módulo de TizenBrew directo

Documentado en el código de TizenBrew 2.0.5 (lo usa TizenTube), sin probar desde Sofadash:

```js
var data = new tizen.ApplicationControlData('module', [JSON.stringify({
  moduleName: '@foxreis/tizentube',   // nombre tal como figura en TizenBrew
  moduleType: 'npm',                  // 'npm' o 'gh'
  args: ''
})]);
tizen.application.launchAppControl(
  new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/view', null, null, null, [data]),
  'xvvl3S1bvH.TizenBrewStandalone', onOk, onError);
```

La lista de módulos se le pide al servicio de TizenBrew por WebSocket en `ws://127.0.0.1:8081`, mandando `{"type":4}`. Responde `{"type":4,"payload":[{"fullName":"npm/@foxreis/tizentube","appName":"TizenTube",…}]}`, o `payload: null` mientras los carga. Leído en el código de TizenBrew 2.0.5 el 10 de diciembre de 2026, sin probar en la tele. Dos cuidados:

- El servicio solo corre si TizenBrew se abrió desde que se prendió la tele.
- Le habla solo al último que se conectó: una conexión de Sofadash mientras TizenBrew abre un módulo puede cortarle la apertura. Por eso Sofadash pide la lista solo cuando el usuario toca "Buscar módulos", y se desconecta enseguida.

TizenBrew viene con TizenTube (`npm/@foxreis/tizentube`) de fábrica.

## Servicio propio

**Un servicio propio en Tizen 5.5 corre en Node 4.4**, no en el 16.5 que medimos dentro de TizenBrew. Lo documentan [Vetro](https://github.com/andrearicci93/vetro) ("Node 4.4 (Tizen 5.5 and older) cannot parse destructuring") y Tessel. En la TU7100 se vio el síntoma con la 0.4.1 (10 de diciembre de 2026): la tele acepta arrancar el servicio, pero nadie responde en el puerto (`Failed to fetch`). Con la 0.4.2, que baja el servicio a ES5, se confirmó el mismo día que vincular Home Assistant funciona.

- Sin `const`/`let` en la `.wgt`, destructuring, parámetros por defecto, spread, `URL`, `fetch`, `Buffer.from` ni `Object.values`. `npm run wgt` baja `service/index.js` a ES5 y falla si no puede.
- Sus certificados raíz son de 2016: un `https://` de hoy puede no validar.

La 0.4.0 declara un `tizen:service` en `config.xml`, copiado de cómo lo hace TizenBrew 2.0.5. Se arranca desde la página:

```js
tizen.application.launchAppControl(
  new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/service'),
  tizen.application.getCurrentApplication().appInfo.packageId + '.LinkService', onOk, onError);
```

El servicio exporta `onStart`, `onRequest` y `onStop`. La página le habla por `http://127.0.0.1:8099`.

Desde la 0.6.1 el servicio también mira Home Assistant en HDMI directo (ADR-015). Sin probar en la TU7100:

- Si `tizen.application.launch` desde el servicio trae la app al frente mientras el visor de la tele muestra la entrada.
- Si la tele deja vivo el servicio mientras la página duerme detrás del visor, y por cuánto.
- El WebSocket escrito a mano contra Home Assistant desde Node 4.4.

## Entradas HDMI

### Listar fuentes

```js
tizen.systeminfo.getPropertyValue('VIDEOSOURCE', function (info) {
  // info.connected[] y info.disconnected[]: { type: 'HDMI' | 'TV' | ..., number, editName?, signal? }
}, onError);
```

- En la TU7100 `editName` llega **vacío**. Samsung no le pasa a la app el nombre que detecta por HDMI-CEC. El nombre ("PS5") lo pone el usuario en Sofadash.
- Ordenar con señal primero y después por número.

### Vista previa en un recuadro

```js
tizen.tvwindow.setSource(source, function () {
  tizen.tvwindow.show(onShown, onError, [x + 'px', y + 'px', w + 'px', h + 'px'], 'MAIN');
}, onError, 'MAIN');
```

- Hay **una sola ventana** (`MAIN`): una sola entrada en vivo a la vez.
- Con la posición por defecto el video queda **delante** de la página: es un rectángulo de hardware, **sin esquinas redondeadas y no se escala con CSS**. La tarjeta en vivo no se agranda con el foco: usa borde y sombra.
- El rectángulo se calcula con `getBoundingClientRect()` del elemento y se vuelve a pedir `show()` si el layout cambia.
- Ocultar: `tizen.tvwindow.hide(onOk, onError, 'MAIN')`.

### Pantalla completa dentro de Sofadash, con avisos encima (modo overlay)

```js
document.documentElement.style.background = 'transparent';
document.body.style.background = 'transparent';
tizen.tvwindow.setSource(source, function () {
  tizen.tvwindow.show(onShown, onError, ['0px', '0px', '1920px', '1080px'], 'MAIN', 'BEHIND');
}, onError, 'MAIN');
```

- Con `zPosition` `'BEHIND'` el video va detrás de la página. Todo lo que la página dibuje encima (avisos) se ve sobre el video. Verificado.
- La página tiene que ser transparente donde se ve el video.
- Mientras Sofadash está en primer plano, las teclas del control llegan a Sofadash. El dispositivo se maneja con su propio control (en la prueba, el joystick de la PS5). A verificar: si el control de la tele sigue manejando la consola por HDMI-CEC.

### Paso directo (modo HDMI directo)

```js
tizen.tvwindow.setSource(source, function () {
  tizen.application.launch('org.tizen.tv-viewer', onOk, function () {
    tizen.application.launchAppControl(
      new tizen.ApplicationControl('http://tizen.org/appcontrol/operation/main'),
      'org.tizen.tv-viewer', onOk, onError);
  });
}, onError, 'MAIN');
```

Verificado: la tele pasa a la entrada (PS5 en HDMI 2) igual que desde su menú de fuentes. Es la técnica que usa AeroTizen.

## Sonido

```js
tizen.tvaudiocontrol.setMute(true);   // requiere privilege tv.audio
tizen.tvaudiocontrol.isMute();        // estado actual
```

- Es el **mute global** de la tele. Sofadash guarda el estado del usuario al arrancar y lo restaura al salir, al abrir otra app y al pasar a un HDMI.
- A verificar: si la tele muestra un ícono de mute en pantalla cuando Sofadash silencia la vista previa.

## Teclas del control

| Tecla | `keyCode` | Registro |
|---|---|---|
| Flechas | 37, 38, 39, 40 | No hace falta |
| OK | 13 | No hace falta |
| Back | 10009 | No hace falta (con `hwkey-event="enable"`) |
| Rojo, verde, amarillo, azul | 403, 404, 405, 406 | `tizen.tvinputdevice.registerKey('ColorF0Red')`, `ColorF1Green`, `ColorF2Yellow`, `ColorF3Blue` |

## Rendimiento y almacenamiento

- `localStorage` persiste entre aperturas en la .wgt (origen `file://` de la app). Usarlo para el estado guardado de arranque.
- No hay forma de abrir la app antes de que el usuario la pida (sin precarga). Para arrancar en Sofadash: "Autoejecutar última app" de la tele o una automatización de Home Assistant.

## Fuentes

- [Samsung: especificaciones del motor web](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html)
- [Samsung: API Application](https://developer.samsung.com/smarttv/develop/api-references/tizen-web-device-api-references/application-api.html)
- [Samsung: API TVWindow](https://developer.samsung.com/smarttv/develop/api-references/tizen-web-device-api-references/tvwindow-api.html)
- [Samsung: precarga de apps](https://developer.samsung.com/tv/develop/guides/fundamentals/prelaunching-applications)
- [TizenBrew](https://github.com/reisxd/TizenBrew) (código 2.0.5) y [AeroTizen](https://github.com/helalaou/AeroTizen) (paso directo a HDMI, compatibilidad en teles 2020)
- [Guía de debloat de Tizen](https://github.com/ardazeytin/samsung-tizen-tv-debloat)
