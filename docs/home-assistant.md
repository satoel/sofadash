# Home Assistant

Home Assistant es opcional y se configura entero desde Ajustes › Home Assistant (diseño: `design/screens/09-ajustes-home-assistant.png`). Cada función se puede apagar, y lo que se muestra se elige y se ordena. Sofadash tiene que ser un buen launcher aunque Home Assistant esté apagado.

## Conexión

- Vinculación por QR desde el celular (Ajustes › Home Assistant › Vincular):
  1. La tele arranca su servicio (`service/index.js`), que por 5 minutos sirve una página en el puerto 8099, y muestra el QR y un código de 4 dígitos.
  2. En el celular se pone la dirección de Home Assistant. El servicio comprueba que la tele lo encuentre.
  3. El celular entra con el login de Home Assistant, que vuelve a la tele con una clave de un solo uso. También se puede pegar un token.
  4. Sofadash cambia esa clave por un token de larga duración propio ("Sofadash" y la fecha, en el perfil del usuario) y cierra la sesión temporal.
  - Con 5 códigos mal se cierra. Lo que se escribe en el celular solo lo puede leer Sofadash, en la misma tele y con un secreto de esa vinculación. Viaja por la red local sin cifrar, igual que Home Assistant por `http://`.
- Vinculación sin celular (Ajustes › Home Assistant › Vincular desde la tele): dirección, usuario, contraseña y, si hace falta, el código de verificación, con un teclado en pantalla. Usa el mismo login que la página de Home Assistant (`/auth/login_flow`). La contraseña no se guarda: se cambia por un token propio, igual que con el QR. No depende del servicio. A verificar en la tele: que la página pueda leer las respuestas de `/auth/login_flow`, que no traen cabeceras CORS.
- Sofadash solo escucha las entidades que sabe mostrar (`DOMAINS`, en `entities.ts`), el timbre y la alarma.
- WebSocket `/api/websocket` con `home-assistant-js-websocket`. Reconexión con espera exponencial de 1 a 30 s.
- El token se guarda solo en el almacenamiento de Sofadash y nunca va a logs. Se recomienda un usuario de Home Assistant dedicado, sin permisos de administrador.

## Interruptor general

"Usar Home Assistant", arriba de todo en Ajustes. Apagado:

- Sofadash no abre el WebSocket ni guarda datos de la casa.
- Desaparecen de todos los temas los widgets que dependen de Home Assistant, junto con la pantalla Casa y sus atajos de teclas.
- Ajustes › Home Assistant muestra solo el interruptor y "Vincular".
- El token queda guardado: al prenderlo de nuevo no hay que volver a vincular. "Olvidar Home Assistant" lo borra.

## Funciones

Cada una se prende y se apaga por separado. Una función apagada no se suscribe a nada en Home Assistant, para ahorrar memoria y red.

| Función | Qué hace | Widgets o pantallas | Por defecto |
|---|---|---|---|
| Casa en el Inicio | Tarjetas con las entidades destacadas, incluidas cámaras | `house.summary`, `ha.status`, `cameras` | Prendida |
| Escenas | Fila de escenas y scripts en el Inicio, tecla roja | `scenes` | Prendida |
| Pantalla Casa | Ambientes y control de cada entidad, tecla verde | pantalla Casa, `house.rooms` | Prendida |
| Avisos | Avisos sobre el Inicio y sobre el HDMI en modo overlay | capa de avisos | Prendida |
| Clima | Temperatura y estado desde una entidad `weather` | `weather` | Prendida |
| Ahora suena | Lo que suena en un `media_player`, con controles | `nowplaying` | Apagada (llega en 1.1) |
| Casa en modo ambiente | Luces encendidas por ambiente y puertas, ventanas o cerraduras abiertas en el protector de pantalla, con los ambientes elegidos para Casa (`showAmbient`) | parte de la pantalla Ambiente | Prendida |

Si se agrega una función nueva, se suma a esta tabla, a la configuración y a Ajustes.

## Qué se muestra

Cada fila abre un selector: lista con casillas, OK marca o desmarca, mantener OK y las flechas mueven un elemento para ordenarlo.

| Fila | Qué se elige | Fuente en Home Assistant | Por defecto |
|---|---|---|---|
| Ambientes | Qué áreas aparecen en Casa y en qué orden | Registro de áreas | Las áreas con al menos una entidad que Sofadash sabe controlar |
| Entidades del Inicio | Las tarjetas de "Casa en el Inicio" y su orden | Estados (`subscribe_entities`) | Las primeras 4 luces, climas, cerraduras o cámaras |
| Escenas | Escenas y scripts de la fila, y su orden | Dominios `scene` y `script` | Todas las escenas, hasta 6 |
| Avisos que llegan a la tele | Fuentes de avisos y su prioridad | Ver abajo | Las tres fuentes prendidas |
| Clima | Qué entidad `weather` usar | Dominio `weather` | La primera que haya |
| Ahora suena | Qué `media_player` mostrar | Dominio `media_player` | Ninguno |

La cantidad de tarjetas que entra depende del tema: el widget muestra las primeras N de la lista ordenada.

## Tarjetas del Inicio

Lo que se ve de la casa es una lista de tarjetas (`app/src/services/home-assistant/tiles.ts`):

```json
{ "id": "m1x2", "entities": ["light.living", "switch.lampara"], "name": "Living", "place": "card" }
```

- Con más de una entidad es un grupo: OK apaga todo si hay algo prendido, y si no, prende todo.
- `place`: `card` (tarjeta) o `chip` (al lado del clima).
- `name` vacío usa el de la primera entidad.
- `tiles: null` es automático: hasta 4 entre luces, climas, cerraduras y cámaras. Se vuelve lista propia con la primera edición.
- OK hace lo obvio: prender, apagar, abrir o cerrar una persiana, ejecutar una escena. Lo que no se prende, o no conviene tocar por error (cerraduras), abre su panel. Mantener OK siempre abre el panel.
- Para elegir no se muestran las entidades ocultas ni las de configuración o diagnóstico, según el registro de Home Assistant.

## Pantalla Casa

Todos los dispositivos, por ambiente (`app/src/services/home-assistant/rooms.ts`). Los ambientes son las áreas de Home Assistant; lo que no tiene área va a "Otros".

- No se muestran los sensores sueltos que no son de temperatura, humedad, puertas o movimiento, ni las acciones sin área.
- OK y mantener OK hacen lo mismo que en el Inicio.
- "Apagar luces y clima" no toca los enchufes: uno puede ser la heladera.
- Sofadash escucha esos dispositivos solo mientras la pantalla está abierta.
- `rooms: null` muestra todos los ambientes; si no, es la lista de los elegidos, en orden.

## Cámaras

Se ven de a una imagen fija por vez (`/api/camera_proxy`), no como video: la tele reproduce un solo video, y es el de la entrada HDMI.

| Dónde | Cada cuánto | Tamaño pedido |
|---|---|---|
| Tarjeta del Inicio | 10 s | 320 px |
| Panel de la tarjeta | 2 s | 960 px |
| Pantalla completa | 0,5 s después de la anterior | 1920 px |

La dirección de la imagen la da Home Assistant en `entity_picture`, con una clave propia de la cámara que cambia cada pocos minutos. Esa clave no se guarda. Con Sofadash en segundo plano no se piden imágenes.

## Notificaciones del protector de pantalla

Son las de la campanita de Home Assistant (`persistent_notification/subscribe`), hasta 3 y las más nuevas primero. Una automatización las crea con la acción `persistent_notification.create`. También aparecen como avisos emergentes.

## Fuentes de avisos

1. **Evento de automatización** (la más flexible). Cualquier automatización de Home Assistant dispara el evento y Sofadash lo recibe con `subscribe_events`:

```yaml
# Acción en una automatización de Home Assistant
- event: sofadash_notify
  event_data:
    title: "Terminó el lavarropas"
    message: "Ciclo de 58 minutos"
    image: camera.entrada   # opcional: entidad de cámara o URL de imagen
    priority: normal        # normal | high (high = interrupción en modo HDMI directo)
    duration: 10            # opcional, en segundos; pisa el valor de Ajustes › Avisos
    tag: lavarropas         # opcional: un aviso nuevo con el mismo tag reemplaza al anterior
```

   El nombre del evento sale de `APP_SLUG` (`<slug>_notify`). Si el proyecto cambia de nombre, cambia el evento: documentarlo en el README.

   Home Assistant solo les deja escuchar este evento a los usuarios administradores. Con uno que no lo es, sirve `persistent_notification.create`, que también aparece como aviso (Ajustes › Notificaciones). `duration: 0` lo deja hasta cerrarlo. `priority: high` sirve para el modo HDMI directo (0.6.1): con una entrada abierta así, trae Sofadash al frente con el aviso y la entrada en un recuadro (ver `docs/hdmi.md`). En los demás casos no cambia nada. Con `persistent_notification.create` no hay prioridad.

2. **Timbre:** una entidad `binary_sensor` o `event` del timbre más una cámara. Se eligen en Ajustes › Notificaciones. Con OK la cámara se ve a pantalla completa, y Back cierra el aviso.
3. **Alarma:** un `alarm_control_panel` que pasa a `triggered`. Se elige en Ajustes › Notificaciones. El aviso queda hasta cerrarlo, o hasta que la alarma se apague.
4. **Campanita** (sirve con cualquier usuario). La acción `persistent_notification.create` solo lleva título y mensaje, así que la cámara y la duración van en un comentario dentro del mensaje, que Sofadash no muestra:

```yaml
- action: persistent_notification.create
  data:
    title: "Hay alguien en la puerta"
    message: "Se detectó movimiento <!-- sofadash camera=camera.entrada duration=20 -->"
```

   `duration=0` la deja hasta cerrarla. Solo se aceptan cámaras de la casa, nunca una dirección: algunas notificaciones de Home Assistant repiten texto de desconocidos, como el de un intento de entrar.

Cada fuente se prende y se apaga por separado, y tiene su prioridad. La apariencia (tamaño, posición, transparencia, duración) se elige en Ajustes › Avisos (`docs/hdmi.md`).

## Temas sin huecos

- Cada widget declara de qué función depende (`requires: ["ha.home"]`, por ejemplo).
- El renderizador no dibuja los widgets cuya función está apagada o sin datos. Un contenedor que queda vacío tampoco se dibuja, así no quedan huecos ni títulos solos.
- La navegación espacial se recalcula sola: lo que no se dibuja no es enfocable.
- Las teclas de colores asignadas a una función apagada pasan a su siguiente acción configurada o quedan sin acción. La barra de ayuda de teclas no las muestra.

## Configuración guardada

```json
"homeAssistant": {
  "enabled": true,
  "url": "http://homeassistant.local:8123",
  "features": {
    "home": true, "scenes": true, "houseScreen": true, "notifications": true,
    "weather": true, "nowPlaying": false, "ambient": true
  },
  "areas": ["living", "cocina", "dormitorio", "entrada"],
  "homeEntities": ["light.living", "climate.living", "lock.entrada", "camera.entrada"],
  "scenes": ["scene.cine", "scene.gaming", "scene.cena", "script.apagar_todo"],
  "notificationSources": {
    "event": { "enabled": true },
    "doorbell": { "enabled": true, "entity": "binary_sensor.timbre", "camera": "camera.entrada", "priority": "high" },
    "alarm": { "enabled": true, "entity": "alarm_control_panel.casa", "priority": "high" }
  },
  "weatherEntity": "weather.casa",
  "mediaPlayer": null
}
```

El token no va en este objeto: se guarda aparte y no se exporta con "Exportar configuración".

## Pendiente (después de la 1.0)

- Editar estas listas desde el celular, en la misma página de la vinculación por QR. Es más cómodo que ordenar con el control cuando hay muchas entidades.
