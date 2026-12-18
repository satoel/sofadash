# Entradas HDMI

Las entradas HDMI son ciudadanas de primera en Sofadash: aparecen en el Inicio con la imagen en vivo, se escuchan solo cuando el foco está encima y se abren en uno de dos modos que el usuario elige en Ajustes. El código base está en `docs/platform-notes.md` y en `reference/sofadash-probe/app/index.html`.

## Comportamiento en el Inicio

| Situación | Imagen | Sonido |
|---|---|---|
| Hay una entrada con señal y el foco está en otro lado | En vivo, en la tarjeta de la entrada principal | Silenciado |
| El foco entra a la tarjeta de una entrada | En vivo, esa entrada | **Activado** tras 300 ms de foco estable (con "Al enfocar") |
| El foco sale de la tarjeta | Sigue en vivo | Silenciado de inmediato |
| La entrada no tiene señal | Tarjeta chica, sin video: nombre y "Sin señal" | — |
| Se abre Ajustes, Todas las apps u otra pantalla de Sofadash | Sigue en vivo, en chico (240 × 135), arriba a la derecha; con "Imagen flotante" apagada, se oculta | Silenciado, salvo con "Siempre"; sin imagen, estado del usuario restaurado |
| Se abre una app | Se oculta la ventana de TV | Estado del usuario restaurado |
| Sofadash pasa a segundo plano | Se oculta la ventana de TV | Estado del usuario restaurado |

Reglas:

- Hay **una sola ventana de TV** (`MAIN`). Si hay varias entradas con señal, solo una está en vivo: la que tiene el foco o, si ninguna lo tiene, la **entrada principal** (Ajustes; por defecto, la última que se abrió).
- Cambiar de entrada en la ventana tarda unos 75 ms después de la primera vez (673 ms la primera): se puede hacer al mover el foco entre tarjetas.
- La imagen en vivo es un **rectángulo de hardware**: no tiene esquinas redondeadas y no se escala con el foco. La tarjeta en vivo marca el foco con borde blanco y sombra, sin `scale`. El marco redondeado de la tarjeta rodea al video con un margen interno.
- Por lo mismo, **nada se dibuja sobre el video**: el nombre de la entrada, "En vivo" y el ícono de sonido van en una franja debajo. Difiere de `design/screens/01-inicio.png`, que los muestra encima.
- Los avisos del Inicio no se dibujan sobre el rectángulo del video (en la vista previa el video va delante de la página).
- Si el layout mueve la tarjeta (scroll, cambio de tema, animación), se vuelve a pedir `show()` con el rectángulo nuevo al terminar el movimiento.
- Las entradas van en su propia fila, arriba de la cinta de apps: así la imagen no tapa ni corta ninguna tarjeta.
- Ajustes › Entradas HDMI › "Imagen en vivo" la apaga en todas las pantallas; "Imagen flotante", solo fuera del Inicio. "Sonido de la vista previa" elige cuándo se escucha: **al enfocar la entrada** (por defecto), **siempre** o **nunca**. La tabla describe el valor por defecto.

## De fondo en el protector de pantalla

Ajustes › Protector de pantalla › Fondo. La entrada se ve a pantalla completa detrás de la página, igual que en overlay, pero **sin sonido**, salvo con "Sonido de la vista previa" en "Siempre". Si no tiene señal, queda el fondo del tema. El protector nunca aparece mirando una entrada o una cámara, ni al escribir.

## Sonido

El mute de la tele es global. Máquina de estados de `AudioService`:

- Al arrancar: `userMuted = tvaudiocontrol.isMute()`.
- `previewMuted(true)`: silencia solo si `userMuted` es falso.
- `previewMuted(false)`: quita el silencio solo si `userMuted` es falso.
- Si el usuario aprieta la tecla de mute del control mientras está en Sofadash, se actualiza `userMuted`.
- `restore()`: deja el mute como estaba `userMuted`. Se llama siempre en: `visibilitychange` oculto, antes de abrir una app, antes del paso directo a HDMI, al entrar al modo overlay y al cerrar Sofadash.
- Prueba en la tele pendiente: si aparece un ícono de mute en pantalla al silenciar la vista previa. Si aparece y molesta, la alternativa es bajar el volumen a 0 con `tvaudiocontrol.setVolume()` y restaurarlo (a verificar).

## Abrir una entrada: dos modos

Ajustes › Entradas HDMI › "Al abrir una entrada". El valor por defecto es **Con avisos (overlay)**. En las pruebas no se percibió más lag que en el modo directo.

### Con avisos (overlay)

- El HDMI se muestra a pantalla completa **dentro de Sofadash**, con el video detrás de la página (`zPosition` `'BEHIND'`) y la página transparente.
- Sofadash dibuja encima la capa de avisos de Home Assistant (timbre, cámara, alarmas) y nada más. Sin relojes ni barras fijas: la pantalla es de lo que se esté viendo.
- El sonido es el del HDMI (`restore()` del mute).
- Teclas en este modo:
  - **Back:** vuelve al Inicio.
  - **OK sobre un aviso visible:** abre la acción del aviso (por ejemplo, la cámara a pantalla completa).
  - **Colores:** atajos configurables (por defecto, rojo = escenas).
  - El resto de las teclas se ignora. El dispositivo (consola, PC, decodificador, Chromecast) se maneja con su propio control.
- A verificar en la tele: si el control remoto de la tele sigue manejando el dispositivo por HDMI-CEC en este modo.

### HDMI directo

- `setSource` + visor nativo de la tele (`org.tizen.tv-viewer`). Sofadash sale de pantalla.
- Cero procesamiento de Sofadash en el medio. Sin avisos encima.
- Avisos importantes en este modo: **interrupción** (0.6.1, a probar en la tele). Ante un evento prioritario, el servicio de Sofadash lo trae al frente con la cámara grande y la entrada en un recuadro. Con OK se vuelve a la entrada en modo directo.

#### Cómo funciona la interrupción

1. Antes de pasar la entrada al visor de la tele, la página le pide al servicio que mire la casa (`POST /app/watch`, solo desde la misma tele): dirección y token de Home Assistant, el timbre y la alarma elegidos en Ajustes › Notificaciones, y el evento `sofadash_notify`. Si el servicio tarda más de 2,5 segundos, la entrada se abre igual.
2. La página queda dormida detrás del visor (`background-support="disable"`). El servicio abre su propio WebSocket a Home Assistant (`/api/websocket`, `subscribe_entities` y `subscribe_events`).
3. Cuenta como prioritario: el timbre que suena, la alarma que se dispara y un `sofadash_notify` con `priority: high`. El estado al conectarse no cuenta.
4. El servicio guarda el aviso (10 minutos), deja de mirar y abre Sofadash con `tizen.application.launch`.
5. Al volver a estar visible, la página le pregunta qué pasó (`POST /app/alert`, una sola vez) y muestra la pantalla de interrupción: la cámara del aviso (si tiene), el texto, la entrada en un recuadro de 640×360 y el botón "Volver a {entrada}", que la abre otra vez en modo directo y vuelve a armar la vigilancia.
6. Si no pasa nada, el servicio deja de mirar a las 12 horas o cuando el usuario vuelve a Sofadash por su cuenta.

Detalles:

- Se apaga en Ajustes › Entradas HDMI › "Avisos importantes en modo directo". Sin Home Assistant vinculado o con las notificaciones apagadas, no se arma.
- Al reconectarse, la página puede ver el mismo timbre: se descarta durante 30 segundos para no avisar dos veces.
- Si el usuario deja la entrada por el menú de la tele para ir a otra app, el servicio sigue mirando y puede traer Sofadash al frente (hasta 12 horas). Se acepta: el timbre sigue siendo importante.
- Con Home Assistant por `https://`, los certificados de 2016 del servicio pueden no validar (ver `docs/platform-notes.md`).

### Por entrada (versión 1.1)

Cada entrada puede tener su propio modo, que pisa el general. Por ejemplo: PS5 en overlay y la PC en directo.

## Apariencia de los avisos

Ajustes › Notificaciones (diseño: `design/screens/08-ajustes-avisos.png`). Lo que se elige ahí vale para todos los avisos: sobre el Inicio y sobre el HDMI en modo overlay. Se aplica al instante y queda guardado en la configuración.

| Ajuste | Opciones | Por defecto |
|---|---|---|
| Tamaño | Chico, Mediano, Grande | Mediano |
| Posición | 8 posiciones en una grilla de 3 × 3; el centro no se puede elegir | Abajo a la derecha |
| Transparencia del fondo | 0 a 60 %, de a 10 % con ◀ ▶ | 30 % |
| Duración | 5 s, 10 s, 20 s o hasta cerrarlo | 10 s |
| Sonido | Ping, El de la tele, Sin sonido | Ping |

Cada cambio muestra un aviso de ejemplo, y **Probar ahora** muestra uno con sonido.

- **Sonido:** el ping se genera con Web Audio, no con un archivo, para no quitarle el reproductor al HDMI. Si la vista previa tenía la tele silenciada, se oculta algo más de un segundo para dejar oír el ping sin que se escuche la entrada.
- **Teclas:** si el aviso muestra una cámara, OK la abre y Back lo cierra; si dura hasta cerrarlo, Back lo cierra. El primer 0,8 s no toma teclas, para no quedarse con una que era para otra cosa. Al escribir, nunca.
- **Pruebas:** con el panel de diagnóstico prendido, Ajustes › Idioma y sistema › Notificaciones de prueba muestra todos los formatos, posiciones y tamaños, cada tantos segundos.

Reglas:

- **Tamaños reales, no `scale`:** cada tamaño tiene su ancho y su tipografía, para que el texto se vea nítido. Chico: 440 px de ancho, texto de 20 px. Mediano: 560 px, 22 a 30 px. Grande: 720 px, 28 a 36 px. Nunca menos de 20 px.
- **Posición dentro de la zona segura:** 96 px a los lados y 54 px arriba y abajo. El centro queda libre para lo que se esté viendo.
- **Solo el fondo se transparenta:** el texto, los íconos y la imagen de la cámara quedan opacos. Desde un 30 % de transparencia el texto lleva una sombra suave para mantener el contraste. No hay blur detrás del panel (`backdrop-filter` no existe en M69).
- **Sobre la tarjeta en vivo del Inicio:** el video de la vista previa va delante de la página, así que taparía el aviso. Si el aviso se superpone con la tarjeta en vivo, el video de la tarjeta se oculta mientras el aviso está en pantalla y vuelve al cerrarse.
- **Varios avisos a la vez:** se apilan desde la posición elegida hacia el centro de la pantalla, con un máximo de 3 visibles (2 en grande). Solo el más nuevo muestra su imagen.
- **Temas:** el tema define el estilo del aviso (colores, radios, sombra) con los tokens `notification.*`. Tamaño, posición, transparencia y duración son del usuario y pisan lo que diga el tema.
- **Configuración guardada:**

```json
"notifications": { "enabled": true, "size": "m", "position": "bottom-right", "transparency": 30, "seconds": 10, "sound": "ping", "showBell": true, "doorbell": null, "doorbellCamera": null, "alarm": null }
```

`seconds: null` significa "hasta cerrarlo". Valores de `position`: `top-left`, `top-center`, `top-right`, `middle-left`, `middle-right`, `bottom-left`, `bottom-center`, `bottom-right`.

- **A verificar en la tele:** que el fondo semitransparente se mezcle con el video de la entrada (modo `'BEHIND'`) y no se vea negro ni con bordes raros.

## Nombres de las entradas

- `editName` llega vacío en la TU7100: el nombre lo pone el usuario.
- Se pone manteniendo OK sobre la tarjeta o desde Ajustes › Entradas HDMI, con atajos: PlayStation, Xbox, Nintendo Switch, PC, Chromecast, Apple TV y "Otro".
- Si `editName` trae algo útil en otra tele, se usa como sugerencia. Los nombres genéricos ("HDMI 1", "Dispositivo desconocido") se ignoran (expresión regular en la sonda).
- Extra (después de la fase 2): si Home Assistant sabe qué pasa en el dispositivo, la tarjeta lo puede mostrar. Por ejemplo, con la integración de PlayStation Network: "PS5 · Stellar Blade".

## Entradas sin señal

- Una entrada que alguna vez tuvo señal queda en el Inicio como una tarjeta del tamaño de una app, con "Sin señal". Lo mismo si tiene señal pero no es la que está en vivo. Solo crece cuando muestra video.
- Una entrada que nunca tuvo señal no aparece en el Inicio: es un puerto sin uso. Todas se ven en Ajustes › Entradas HDMI, donde se pueden nombrar y ocultar.
- `VIDEOSOURCE` no avisa cuando aparece señal: Sofadash vuelve a consultar al volver a primer plano y cada 30 s mientras el Inicio está visible. Es liviano (164 ms medidos).

## Al prender la tele

Muchos dispositivos se prenden con la tele por HDMI-CEC cuando la tele arranca en su entrada. Con "Autoejecutar última app" la tele arranca en Sofadash y no en la entrada. Sofadash muestra esa entrada en vivo en su tarjeta si tiene señal, y con OK se abre.
