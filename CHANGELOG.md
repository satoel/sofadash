# Cambios

Versiones según [SemVer](https://semver.org/lang/es/). Mientras sea 0.x, puede cambiar cualquier cosa.

## 0.7.1 · 2026-12-24

- Arreglo: en Ajustes › Apariencia y temas, el "Layout del Inicio" (Filas o Grilla) quedaba cortado abajo y tapado por las pestañas, y con ↓ el foco saltaba a las pestañas sin dejar verlo. La sección no tenía scroll y era más alta que el lugar que queda arriba de la barra.
- Ahora todas las secciones de Ajustes tienen scroll: con ↓ se recorre todo, la tarjeta con el foco siempre queda a la vista, y recién después de la última se llega a las pestañas. La parte que se mueve termina arriba de la barra, así que nada queda debajo de las pestañas.
- Toda tarjeta dentro de una zona con scroll se muestra sola al recibir el foco, sin que cada pantalla tenga que pedirlo.
- Más pruebas (416). El paquete pesa 145,5 KB comprimido, de 150.
- Falta probarlo en la tele: ver `docs/tv-checklist.md`.

## 0.7.0 · 2026-12-18

- Pantallas al costado: Apps, Jellyfin, Inicio, Casa, Juegos de la PC, las pantallas propias y Ajustes quedan una al lado de la otra, con el Inicio en el medio y Ajustes al final. Con ← o → desde el borde de una pantalla se pasa a la de al lado. En los bordes flotan flechas semitransparentes con el nombre de la pantalla que viene (ADR-017).
- Pestañas: los botones de abajo (antes Casa y Ajustes) ahora son una pestaña por pantalla, con la actual marcada. Se llega con ↓; con OK se cambia de pantalla y el foco queda en las pestañas, para seguir saltando.
- Ajustes › Pantallas: cambiar el orden, ocultar pantallas (menos el Inicio) y agregar hasta 6 pantallas propias. Cada una tiene nombre y usa un layout o "Módulos" (reloj, clima, estado de la conexión, casa, escenas, apps en fila o en grilla, de 1 a 3 columnas).
- Layouts en los temas (API de temas 1.1): un tema puede traer hasta 4 layouts, validados al instalar y con `npm run validate-theme`. Se pueden usar en el Inicio y en las pantallas propias. El tema de ejemplo Cine trae uno.
- Incluye el arreglo de la 0.6.3 (teclado y botón Siguiente de Moonlight).
- Más pruebas (411). El paquete pesa 145,4 KB comprimido, de 150.
- Falta probarlo en la tele: ver `docs/tv-checklist.md`. El dibujo de las pantallas en `design/renders/` es a mano, no una captura.

## 0.6.3 · 2026-12-18

- Arreglo: las pantallas de Moonlight (buscar la PC y elegir cómo prenderla), Jellyfin (entrar y el código de Quick Connect), los juegos de la PC y la de escribir la dirección de un tema quedaban pegadas al borde de la tele. Por eso el teclado se cortaba a la izquierda aunque sobraba lugar, y el botón Siguiente se estiraba hasta el borde derecho. Ahora respetan el mismo margen que Ajustes.
- Los botones al lado del teclado (Siguiente, Entrar, Atrás, Guardar) tienen un ancho máximo y ya no son una barra de lado a lado.
- Lo escrito con el teclado ya no se sale de su lugar: si no entra, se corta el principio y queda a la vista lo último que se escribió (direcciones largas de temas, contraseñas, nombres).
- Una prueba nueva revisa que toda pantalla nueva respete el margen de la tele (392 pruebas).
- Falta probarlo en la tele: ver `docs/tv-checklist.md`.

## 0.6.2 · 2026-12-18

- Modo ambiente con la casa: el protector de pantalla muestra abajo a la izquierda las luces encendidas por ambiente (hasta tres) y las puertas, ventanas o cerraduras que quedaron abiertas, o "Puertas cerradas". Abajo dice "Cualquier tecla para volver".
- Se apaga en Ajustes › Home Assistant › Modo ambiente › "Casa en modo ambiente". Viene prendido y usa los ambientes elegidos para la pantalla Casa.
- Más espacio para lo que viene: el paquete bajó de 149,8 a 141,9 KB comprimido, con lo nuevo incluido (ADR-016).
- Arreglos: el servicio de la tele devolvía mal el ping de Home Assistant cuando traía bytes que no eran texto; las notificaciones ya no se llevan OK ni Atrás mientras se escribe la dirección de un tema; un error tardío al armar la vigilancia del HDMI directo ya no queda sin atender.
- Código más ordenado: la vinculación por celular, las esperas con límite de tiempo, los mensajes de error y los selectores de entidades se escriben una sola vez. Más pruebas (388).
- Falta probarlo en la tele: ver `docs/tv-checklist.md`.

## 0.6.1 · 2026-12-18

- Avisos importantes en HDMI directo: con una entrada abierta en modo directo, el timbre, la alarma y las notificaciones con `priority: high` traen Sofadash al frente. Se ve la cámara grande (si hay), el aviso y la entrada en un recuadro arriba a la derecha. Con OK en "Volver a …" se vuelve a la entrada en modo directo.
- Mientras la entrada está abierta, quien mira la casa es el servicio de la tele: se conecta a Home Assistant por su cuenta, con el mismo token, y deja de mirar al volver a Sofadash o a las 12 horas.
- Se apaga en Ajustes › Entradas HDMI › "Avisos importantes en modo directo" (aparece con el modo directo elegido). Viene prendido. También hace falta tener las notificaciones prendidas.
- Falta probarlo en la tele: ver `docs/tv-checklist.md`.

## 0.6.0 · 2026-12-18

- Temas de la comunidad: en Ajustes › Apariencia y temas › Instalar tema se pasa la dirección desde el celular, con el QR, o se escribe en la tele. Sirve `usuario/repo@versión` de GitHub, un enlace a un `.zip` o a una carpeta.
- Antes de instalar, la tele revisa el tema con el mismo validador que los incluidos (más el tamaño, las rutas y la versión de la API) y, si algo falla, dice qué.
- Los temas instalados quedan guardados, andan sin internet y se validan otra vez al arrancar.
- Para un tema de GitHub, "Buscar una versión nueva" pregunta solo cuando se aprieta. "Quitar el tema" lo saca y vuelve al tema Sofadash.
- Para autores: `npm run validate-theme -- ./mi-tema` y un tema de ejemplo en `examples/tema-cine`.

## 0.5.2 · 2026-12-18

- Jellyfin, opcional: en Ajustes › Jellyfin se entra con Quick Connect o con usuario y contraseña. En el Inicio aparece una tarjeta que abre "Seguir viendo" y "Agregado hace poco", con pósters y progreso.
- Reproductor propio para Jellyfin: arranca donde quedó, OK pausa, izquierda y derecha saltan 10 segundos, y Jellyfin se entera de lo visto. Si el archivo no se puede reproducir tal cual, lo pide convertido. Manteniendo OK se abre la app de Jellyfin.
- Moonlight, opcional: en Ajustes › Moonlight se busca la PC con el usuario y la contraseña de Sunshine (no se guarda). En el Inicio aparece "Juegos de la PC", con las portadas, y cada juego se abre directo en Moonlight.
- Prender la PC desde la pantalla de juegos, con un botón, interruptor o script de Home Assistant (por ejemplo, Wake on LAN).
- Las dos cosas vienen apagadas: sin configurarlas, el Inicio queda igual que antes.

## 0.5.1 · 2026-12-13

- Pantalla Casa: todos los dispositivos, ambiente por ambiente. Se abre desde el Inicio, al lado de Ajustes, o con una tecla de color.
- Ajustes › Home Assistant: elegir y ordenar los ambientes, o apagar la pantalla Casa.
- Las notificaciones de la campanita también pueden traer una cámara y una duración: ya no hace falta un usuario administrador.
- Aviso cuando se dispara la alarma, en Ajustes › Notificaciones.
- Logo nuevo: en el ícono de la tele, al arrancar, en el primer paso y en Ajustes › Idioma y sistema.

## 0.5.0 · 2026-12-10

- Notificaciones emergentes sobre cualquier pantalla y sobre el HDMI con avisos: las que mandan las automatizaciones (evento `sofadash_notify`), las de la campanita de Home Assistant y el timbre, con su cámara.
- Ajustes › Notificaciones: posición, tamaño, transparencia, duración y sonido (un ping, el de la tele o ninguno).
- Notificaciones de prueba cada tantos segundos, con todos los formatos, en Ajustes › Idioma y sistema, con el panel de diagnóstico prendido.
- Restablecer de fábrica, en Ajustes › Idioma y sistema.
- Arreglado: al terminar de vincular desde la tele, Ajustes podía saltar a Apariencia y temas.

## 0.4.5 · 2026-12-10

- Protector de pantalla con la hora, la temperatura y las notificaciones de Home Assistant. En Ajustes › Protector de pantalla se apaga, se elige cuándo aparece y su fondo: el del tema o una entrada HDMI.

## 0.4.4 · 2026-12-10

- Cámaras: miniatura en la tarjeta del Inicio, en grande en su panel y a pantalla completa con OK.

## 0.4.3 · 2026-12-10

- Qué se ve de la casa en el Inicio: elegir, agrupar, ordenar y nombrar, en Ajustes › Home Assistant.
- Más dispositivos: interruptores, ventiladores, persianas, temperatura, humedad, puertas, movimiento y otros sensores.
- Panel de cada tarjeta, manteniendo OK: color y brillo de las luces, temperatura y modo del aire, posición de las persianas.
- Las cerraduras se abren desde su panel, ya no manteniendo OK.
- Un dato se puede ver al lado del clima, por ejemplo la temperatura de adentro.
- Elegir las escenas del Inicio, y ocultar lo que no interesa.
- YouTube aparece una sola vez y con su ícono. El ícono de cualquier app se puede cambiar, manteniendo OK.
- Textos cortados o fuera de lugar: revisados en los seis idiomas.
- Arreglado: algunas opciones que aparecían sobre la marcha no se podían alcanzar con el control.

## 0.4.2 · 2026-12-10

- Vincular Home Assistant con el QR: el servicio estaba escrito para una versión de Node más nueva que la de la tele, y no arrancaba.
- Vincular Home Assistant desde la tele, con usuario y contraseña, sin QR ni celular.

## 0.4.1 · 2026-12-10

- Idiomas: español, inglés, chino, japonés, alemán y ruso, en Ajustes › Idioma y sistema.
- Configuración inicial en siete pasos la primera vez: idioma, ciudad, hora y temperatura, tema, layout, entradas y Home Assistant.
- Vincular Home Assistant: corregida la causa más probable de que no apareciera el QR. Si falla, la pantalla dice por qué.
- El panel de diagnóstico muestra la versión del motor.

## 0.4.0 · 2026-12-10

- Home Assistant: se vincula con un código QR y el celular, en Ajustes › Home Assistant.
- Casa en el Inicio: luces, aire, cerraduras y cámaras en vivo. OK prende o apaga; las cerraduras piden mantener OK.
- Escenas en el Inicio.
- Si Home Assistant se cae, Sofadash sigue andando y se reconecta solo. Se puede apagar u olvidar.

## 0.3.6 · 2026-12-10

- Dos temas con fondo animado: Ondas y Campo.
- El fondo puede quedar animado, quieto o liso, en Ajustes › Apariencia y temas.

## 0.3.5 · 2026-12-10

- Cinco temas nuevos: Medianoche, Bosque, Brasa, Ciruela y Contraste.
- El tema y el layout del Inicio se eligen por separado: cualquier tema va con Filas o con Grilla.
- Módulos de TizenBrew: aparecen como una app más. Ajustes › Módulos de TizenBrew busca los instalados.
- Teclas de colores a elección, en Ajustes › Teclas de colores.
- Al entrar a una sección de Ajustes, el foco va a su primera opción.

## 0.3.4 · 2026-12-10

- Ajustes › Apariencia y temas: cambia de tema en el momento y elige el color de acento.
- Tema nuevo, Grilla: la entrada en grande a la izquierda y las apps en grilla.
- ↓ ↓ ↑ ↑ → ← → ← vuelve al tema Sofadash desde cualquier pantalla.
- Por dentro: los temas pueden traer `theme.css`, limitado al Inicio.

## 0.3.3 · 2026-12-10

- Ajustes › Entradas HDMI › Imagen flotante: elige si la imagen sigue a la vista fuera del Inicio.

## 0.3.2 · 2026-12-10

- La imagen de la entrada va arriba y la cinta de apps ocupa todo el ancho: ninguna tarjeta queda cortada.
- La imagen sigue a la vista, en chico, en Todas las apps, Ajustes y el resto de las pantallas.
- Sonido de la vista previa a elección: al enfocar la entrada, siempre o nunca.
- Íconos animados del clima, con versión de día y de noche.

## 0.3.1 · 2026-12-09

- Todo se puede usar sin las teclas de colores: Ajustes está al pie del Inicio.
- Panel de diagnóstico con ↑ ↑ ↓ ↓ ← → ← → o desde Ajustes › Sistema. Reemplaza a mantener rojo.
- Mantener Back vuelve un solo nivel.
- La tarjeta con foco ya no queda cortada cuando terminan de cargar las apps.
- Por dentro: tests de punta a punta y código reorganizado.

## 0.3.0 · 2026-12-09

- Fijar, mover y ocultar apps: mantener OK sobre una app.
- La fila del Inicio se desplaza si hay más apps fijadas de las que entran.
- Ponerle nombre a una entrada HDMI u ocultarla: mantener OK sobre la tarjeta o desde Ajustes.
- Una entrada sin imagen ocupa lo mismo que una app.
- El panel de tiempos (mantener rojo) muestra qué informa la tele de cada HDMI.

## 0.2.1 · 2026-12-09

- Clima de la ciudad elegida en el Inicio, en Celsius o Fahrenheit.
- Reloj de 12 o 24 horas.

## 0.2.0 · 2026-12-09

- Inicio con el tema Sofadash: reloj, entradas HDMI en vivo y apps.
- Entradas a pantalla completa, con avisos (overlay) o directo.
- Todas las apps y Ajustes › Entradas HDMI.

## 0.1.0 · 2026-12-09

- Andamiaje: plataforma Tizen y simulada, navegación con el control y empaquetado `.wgt`.
