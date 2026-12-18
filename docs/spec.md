# Sofadash — especificación

Versión de la especificación: 2026-12-18. Nombre: ver `docs/naming.md`. Diseño: `design/`.

## Qué es

Sofadash es un launcher minimalista para teles Samsung con Tizen 5.5 o superior. Se instala como app propia (`.wgt`) con Apps2Samsung. Junta en una pantalla:

- las apps instaladas, incluidas las sideloadeadas (Moonlight, Jellyfin);
- los módulos de TizenBrew (TizenTube);
- las entradas HDMI, con imagen en vivo;
- el estado y el control de Home Assistant.

Todo se maneja con el control remoto. Es un proyecto de código abierto (MIT) para que lo use cualquiera con una Samsung Tizen.

## Usuarios

- **Comunidad:** dueños de Samsung Tizen que ya sideloadean apps y quieren un home sin publicidad, con su casa integrada.
- **Autores de temas:** diseñan temas sin escribir código, solo JSON, CSS e imágenes.

## Pantallas

| Pantalla | Diseño | Qué hace |
|---|---|---|
| Inicio | `design/screens/01-inicio.png` | Reloj y clima, estado de la casa, escenas, entradas HDMI en vivo y apps |
| Casa | `02-casa.png` | Ambientes de Home Assistant y sus entidades, con control directo |
| Modo ambiente | `03-ambiente-y-timbre.png` | Reloj grande y estado de la casa tras un tiempo sin uso; avisos (timbre) |
| Vincular | `04-vincular.png` | Conectar Home Assistant desde el celular por QR, sin tipear |
| Sistema visual | `05-sistema-visual.png` | Referencia de tokens y estados de foco |
| Ajustes · Entradas HDMI | `06-ajustes-hdmi.png` | Modo al abrir (overlay o directo), vista previa, sonido al enfocar, nombres |
| Ajustes · Apariencia y temas | `07-ajustes-temas.png` | Temas instalados, instalar tema, ajustes del tema |
| Ajustes · Avisos | `08-ajustes-avisos.png` | Tamaño, posición, transparencia y duración de los avisos, con vista previa |
| Ajustes · Home Assistant | `09-ajustes-home-assistant.png` | Interruptor general, funciones que se prenden y apagan, qué se muestra y en qué orden |
| Inicio con pestañas | `design/renders/0.7.0-inicio.svg` | Flechas a los costados y una pestaña por pantalla, dibujo a mano |
| Ajustes · Pantallas | `design/renders/0.7.0-pantallas.svg` | Orden de las pantallas, cuáles se ven, pantallas propias con su layout o sus módulos |

Desde la 0.7.0 (ADR-017), Inicio, Apps, Casa, Jellyfin, Juegos, las pantallas propias y Ajustes forman una sola lista. Se recorre con ← y → desde el borde de cada pantalla, o con las pestañas de abajo. Las demás (menús, teclados, cámaras, reproductor) se abren encima, como antes.

## Requerimientos funcionales

Prioridad: **Debe**, **Debería**, **Podría**. Versión en la que entra. Misma numeración que el documento técnico.

| ID | Requerimiento | Prioridad | Versión |
|---|---|---|---|
| RF-01 | Al abrir, mostrar el Inicio con lo último guardado y actualizarlo de fondo | Debe | 0.2 |
| RF-02 | Listar las apps instaladas con el filtro de sistema de `docs/platform-notes.md` y abrirlas con OK | Debe | 0.2 |
| RF-03 | Fijar, ordenar y ocultar apps del dock (mantener OK para editar) | Debe | 0.3 |
| RF-04 | Mostrar las entradas HDMI con señal en el Inicio, con imagen en vivo | Debe | 0.2 |
| RF-05 | Sonido de la entrada al enfocarla, siempre o nunca, según Ajustes; restaurar siempre el mute del usuario | Debe | 0.2 |
| RF-06 | Abrir una entrada en modo **overlay** (dentro de Sofadash, con avisos encima) o **directo** (visor nativo), según Ajustes; overlay por defecto | Debe | 0.2 |
| RF-07 | Nombrar las entradas (atajos: PlayStation, Xbox, Switch, PC, Chromecast, Apple TV, Otro) | Debe | 0.3 |
| RF-08 | Sistema de temas: tokens, layouts declarativos, CSS acotado; el tema Sofadash es el primero hecho con el sistema | Debe | 0.2 |
| RF-09 | Cambiar de tema en vivo desde Ajustes; volver al tema Sofadash si uno falla o con ↓ ↓ ↑ ↑ → ← → ← | Debe | 0.3.4 |
| RF-10 | Listar y abrir módulos de TizenBrew directo (appControl) | Debe | 0.3 |
| RF-11 | Volver al último elemento en foco al regresar a Sofadash | Debe | 0.2 |
| RF-12 | Teclas de colores como atajos opcionales y configurables. Algunos controles las tienen detrás de otro botón: todo se alcanza también con flechas, OK y Back | Podría | 0.3.5 |
| RF-34 | Panel de diagnóstico (tiempos de arranque, HDMI, teclas) con ↑ ↑ ↓ ↓ ← → ← → o desde Ajustes › Sistema | Debe | 0.3.1 |
| RF-35 | La imagen de la entrada no corta la cinta de apps y sigue a la vista, en chico, en las demás pantallas (se apaga con "Imagen flotante") | Debe | 0.3.2 |
| RF-36 | Íconos animados del clima (sol, luna, nubes, niebla, llovizna, lluvia, lluvia helada, nieve, tormenta y granizo) | Debe | 0.3.2 |
| RF-13 | Vincular Home Assistant a mano (URL + token) y validar con `auth_ok` | Debe | 0.4 |
| RF-14 | Vincular Home Assistant por QR desde el celular | Debe | 0.4 |
| RF-15 | Ambientes y entidades de Home Assistant en vivo; controlar luces, clima, persianas y escenas | Debe | 0.4 |
| RF-16 | Reconectar solo con Home Assistant y avisar si se cae; el launcher sigue andando sin él | Debe | 0.4 |
| RF-17 | Avisos de Home Assistant (timbre, cámara) sobre el Inicio y sobre el HDMI en modo overlay | Debe | 0.5 |
| RF-18 | En modo directo, interrupción para avisos prioritarios (Sofadash al frente con la cámara y la entrada en un recuadro) | Debería | 0.6 |
| RF-19 | Instalar temas desde GitHub, URL o QR, con validación | Debe | 0.6 |
| RF-20 | Protector de pantalla (modo ambiente) tras un tiempo sin uso configurable: hora, temperatura y notificaciones, sobre el fondo del tema o una entrada HDMI | Debería | 0.4.5 |
| RF-21 | Modo por entrada HDMI (pisa el general) | Podría | 1.1 |
| RF-22 | "Ahora suena" (Spotify u otro `media_player`) con controles | Debería | 1.1 |
| RF-23 | Botón "Encender PC y jugar" (Wake-on-LAN + Moonlight) | Podría | 0.5.2 |
| RF-24 | "Seguir viendo" de Jellyfin | Podría | 0.5.2 |
| RF-25 | Búsqueda global de apps, módulos, entradas y entidades | Podría | 1.2 |
| RF-26 | Modo invitado: nadie cambia la casa sin PIN | Podría | 1.2 |
| RF-27 | Exportar e importar la configuración como JSON | Debería | 1.1 |
| RF-28 | Ajustes de avisos: tamaño, posición (8 lugares, nunca el centro), transparencia del fondo, duración, vista previa en vivo y "Probar aviso" | Debe | 0.5 |
| RF-29 | Ajustes de Home Assistant: interruptor general, prender o apagar cada función (Casa en el Inicio, escenas, pantalla Casa, avisos, clima, ahora suena, casa en modo ambiente) y elegir y ordenar ambientes, entidades, escenas, fuentes de avisos, clima y reproductor | Debe | 0.4 |
| RF-30 | Avisos desde cualquier automatización de Home Assistant con el evento `<slug>_notify` (título, texto, imagen, prioridad, duración, tag) | Debe | 0.5 |
| RF-31 | Temperatura actual, estado, máxima y mínima de la ciudad elegida en el Inicio, en Celsius o Fahrenheit, sin Home Assistant | Debe | 0.2.1 |
| RF-32 | Reloj de 12 o 24 horas | Debe | 0.2.1 |
| RF-37 | Pantallas laterales: ← y → en el borde pasan a la pantalla de al lado, con flechas semitransparentes que avisan que hay otra; las pestañas de abajo son las mismas pantallas, con la actual marcada | Debe | 0.7.0 |
| RF-38 | Ordenar y ocultar pantallas, y agregar pantallas propias con un layout o una grilla de módulos de 1 a 3 columnas, desde Ajustes › Pantallas; Ajustes queda siempre al final | Debe | 0.7.0 |
| RF-39 | Los temas de la comunidad pueden traer layouts, validados como los incluidos y por `npm run validate-theme` | Debería | 0.7.0 |
| RF-33 | Una entrada sin imagen para mostrar (sin señal o con la vista previa apagada) ocupa lo mismo que una app; crece solo cuando hay video | Debe | 0.3.0 |

## Requerimientos no funcionales

Misma numeración que el documento técnico. RNF-15 y RNF-16 se sumaron con las entradas HDMI.

| ID | Categoría | Requerimiento | Cómo se mide |
|---|---|---|---|
| RNF-01 | Rendimiento | Primer pintado en 1,5 s o menos e Inicio usable en 3,5 s o menos desde OK; Home Assistant en vivo en 4 s o menos | `performance.timing` y marcas propias en la TU7100 |
| RNF-02 | Rendimiento | Mover el foco responde en 100 ms o menos; las animaciones solo usan `transform` y `opacity` | Inspector remoto de Tizen |
| RNF-03 | Memoria | Heap de JS por debajo de 60 MB tras 1 h abierto | `performance.memory` |
| RNF-04 | Peso | JS + CSS de 150 KB gzip o menos; Preact, sin frameworks pesados | Reporte del build en CI |
| RNF-05 | Compatibilidad | Tizen 5.5 (Chromium M69) en adelante | Pruebas en la TU7100 |
| RNF-06 | Tiempo real | Un cambio en Home Assistant se ve en 1 s o menos en la red local | Marcas de tiempo |
| RNF-07 | Resiliencia | Sin Home Assistant ni internet, el launcher y los temas instalados funcionan; reconecta con espera exponencial de 1 a 30 s | Prueba con la red cortada y Home Assistant apagado |
| RNF-08 | Legibilidad a 3 m | Texto de 20 px o más a 1080p, contraste de 4,5:1 o más, zona segura de 96 px a los lados y 54 px arriba y abajo | Validador de temas y capturas |
| RNF-09 | Navegación | Todo alcanzable con el D-pad; el foco nunca queda atrapado; Back siempre sube un nivel | Tests de navegación espacial |
| RNF-10 | Seguridad | Token solo en el almacenamiento de Sofadash, nunca en logs; temas sin JS; servidor de vinculación solo al vincular, con código de 4 dígitos y vencimiento a 5 min | Revisión de código y prueba manual |
| RNF-11 | Privacidad | Sin telemetría. Nada sale de la casa salvo lo que pide el usuario: la descarga de temas y, si eligió una ciudad, la consulta del clima (ADR-010) | Captura de tráfico |
| RNF-12 | Mantenibilidad | TypeScript estricto, lint, tests de navegación, temas y servicios; CI arma la `.wgt` y la publica en GitHub Releases | Pipeline en verde |
| RNF-13 | Idiomas | Español rioplatense e inglés desde la 1.0 | Archivos de traducción completos |
| RNF-14 | Licencia | MIT | `LICENSE` |
| RNF-15 | Sonido | Al salir de Sofadash, abrir otra app o pasar a un HDMI, el mute queda siempre como lo tenía el usuario | Prueba manual en la tele |
| RNF-16 | Latencia HDMI | El modo overlay no agrega lag perceptible; si lo agrega, existe el modo directo y se elige en Ajustes | Comparación en cámara lenta |

## Versionado

- SemVer para la app. La **API de temas** tiene su propio SemVer (`sofadashApi`), independiente de la app.
- 0.x hasta la publicación. Cada tag publica `sofadash.wgt` en GitHub Releases.
- La configuración guardada lleva `configVersion` (entero). Sofadash migra de N a N+1 al arrancar y guarda un backup del JSON anterior.
- Conventional Commits; `CHANGELOG.md` generado.

## Fases

La versión 0.3 se reparte en entregas chicas:

| Versión | Qué trae | Estado |
|---|---|---|
| 0.3.0 | Fijar, mover y ocultar apps (RF-03), entradas chicas sin imagen (RF-33), nombres de entradas (RF-07) | Hecha, probada en la tele |
| 0.3.1 | Limpieza del código, tests de punta a punta y uso sin teclas de colores (RF-34) | Hecha, probada en la tele |
| 0.3.2 | Vista previa en todas las pantallas (RF-35), sonido a elección (RF-05), íconos del clima (RF-36) | Hecha, a probar en la tele |
| 0.3.3 | Imagen flotante configurable (RF-35) | Hecha, a probar en la tele |
| 0.3.4 | Selector de temas en Ajustes, `theme.css` (RF-09) y layout Grilla | Hecha, a probar en la tele |
| 0.3.5 | Cinco temas, layout aparte del tema (ADR-011), módulos de TizenBrew (RF-10) y teclas de colores configurables (RF-12) | Hecha, a probar en la tele |
| 0.3.6 | Fondos animados en los temas: Ondas y Campo | Hecha, a probar en la tele |

La versión 0.4 (fase 2) también:

| Versión | Qué trae | Estado |
|---|---|---|
| 0.4.0 | Vincular por QR (RF-14) o pegando el token en el celular (RF-13), Casa en el Inicio y escenas (parte de RF-15), reconexión (RF-16) | El QR no apareció en la tele; corregido en 0.4.1 |
| 0.4.1 | Seis idiomas, configuración inicial, diagnóstico de la vinculación | Hecha, a probar en la tele |
| 0.4.2 | QR: servicio compatible con Node 4.4. Vincular desde la tele con usuario y contraseña | Hecha, probada en la tele |
| 0.4.3 | Elegir, agrupar y ordenar qué se ve de la casa en el Inicio (RF-29), panel de luces, aire y persianas (parte de RF-15), íconos de apps, revisión de textos | Hecha, probada en la tele |
| 0.4.4 | Vista previa de las cámaras | Hecha, probada en la tele |
| 0.4.5 | Protector de pantalla (RF-20) | Hecha, probada en la tele |
| 0.5.0 | Notificaciones emergentes (RF-17, RF-28, RF-30), timbre, sonido, pruebas y restablecer de fábrica | Hecha, probada en la tele |
| 0.5.1 | Pantalla Casa con ambientes (RF-15), campanita con cámara y duración, aviso de alarma | Hecha, a probar en la tele |
| 0.5.2 | Jellyfin (RF-24) y Moonlight con Wake-on-LAN (RF-23), opcionales y apagados de fábrica | Hecha, a probar en la tele |
| 0.6.0 | Temas de la comunidad (RF-19): instalar desde GitHub, `.zip` o carpeta, por QR o con el teclado; validador para autores | Hecha, a probar en la tele |
| 0.6.1 | Avisos en HDMI directo (RF-18): el servicio mira Home Assistant y trae Sofadash al frente con la cámara y la entrada en un recuadro | Hecha, a probar en la tele |
| 0.6.2 | Modo ambiente con luces y puertas (RF-20, RF-29), revisión de código y 8 KB menos de paquete | Hecha, a probar en la tele |
| 0.6.3 | Arreglo: margen de la tele en Moonlight, Jellyfin, juegos y temas; teclado y botón Siguiente en su lugar | Hecha, a probar en la tele |
| 0.7.0 | Interfaz modular (ADR-017): pantallas laterales con flechas y pestañas (RF-37), pantallas propias con layout o módulos (RF-38), layouts en los temas (RF-39) | Hecha, a probar en la tele |

| Fase | Versión | Qué entrega | Se da por terminada cuando |
|---|---|---|---|
| 0 · Andamiaje | 0.1 | Repo, build con target `chrome69`, plataforma `mock` y `tizen`, navegación espacial, empaquetado `.wgt`, CI | Una `.wgt` con una pantalla de prueba se instala en la TU7100, el foco se mueve con el control y el DOM está listo en menos de 600 ms |
| 1 · Launcher | 0.2 a 0.3 | Motor de temas + tema Sofadash, Inicio, apps con filtro y caché, entradas HDMI (vista previa, sonido al enfocar, overlay y directo), nombres, Ajustes de HDMI y de temas, módulos de TizenBrew, tema Grilla | Se usa Sofadash todo un día en vez del home de Samsung; RNF-01, 02 y 15 medidos en la tele |
| 2 · Home Assistant | 0.4 a 0.5 | Vinculación (a mano y QR con el servicio), Ajustes de Home Assistant (funciones y qué se muestra), Casa en vivo, escenas, avisos sobre el Inicio y sobre el HDMI (evento de automatización, timbre, alarma) y Ajustes de avisos | Tocar el timbre muestra el aviso sobre una entrada HDMI en modo overlay; con Home Assistant apagado, el Inicio no tiene huecos |
| 3 · Comunidad | 0.6 | Instalación de temas desde GitHub, URL o QR, validador, herramientas para autores, modo ambiente, interrupción en modo directo | Un tema de un repo ajeno se instala, se usa y se desinstala sin romper nada |
| 4 · Publicación | 1.0 | Rendimiento, i18n, README, guía de instalación, releases, pedido de alta en el catálogo de Apps2Samsung | Otra persona instala Sofadash siguiendo solo el README |
