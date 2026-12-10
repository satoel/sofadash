# Pruebas en la tele

Lista viva de lo que hay que verificar en la TU7100. Cada entrega que necesite la tele agrega su bloque. Lo confirmado pasa a `docs/platform-notes.md`.

Cómo instalar: Apps2Samsung › Custom WGT File › `dist/sofadash.wgt` (Host PC IP del Developer Mode = IP de la Mac).

## Pendientes heredados de la sonda

- [ ] **Ícono de mute:** al silenciar la vista previa con `tvaudiocontrol.setMute(true)`, ¿aparece un ícono en pantalla? ¿Molesta?
- [ ] **CEC en overlay:** con la PS5 a pantalla completa dentro de Sofadash, ¿el control de la tele sigue manejando la consola (OK, flechas)? ¿O las teclas solo llegan a Sofadash?
- [ ] **Lag medido:** filmar en cámara lenta (240 fps con el celular) un botón del joystick y la reacción en pantalla, en overlay y en directo. Comparar la cantidad de cuadros.
- [ ] **Volver de la consola:** en modo directo, ¿qué tecla vuelve a Sofadash? ¿Back, Home u otra? ¿Sofadash recuerda el foco?
- [ ] **Abrir un módulo de TizenBrew** con el appControl de `docs/platform-notes.md`. ¿Abre TizenTube directo o pasa por la lista de TizenBrew?
- [ ] **Respaldo REST** `POST http://127.0.0.1:8001/api/v2/applications/<id>`: ¿abre la app sin pedir permiso en pantalla?
- [ ] **`localStorage`:** ¿sobrevive a apagar la tele de la zapatilla?
- [ ] **Aviso semitransparente sobre el video:** en modo overlay, un aviso con fondo `rgba(…, .7)`, ¿se mezcla con la imagen de la PS5 o se ve negro?
- [ ] **Sonido del aviso:** en la prueba de la sonda el aviso no sonó. ¿Se puede reproducir un sonido corto (`<audio>`) sobre el audio del HDMI? Si se puede, se suma como opción en Ajustes › Avisos.

## 0.5.0 · Notificaciones

- [ ] Ajustes › Idioma y sistema › Panel de diagnóstico, y Notificaciones de prueba cada 10 s. ¿Se leen todas a 3 m? ¿Alguna se corta?
- [ ] Con las de prueba prendidas, abrir una entrada HDMI: ¿se ven encima? ¿El fondo transparente se mezcla con la imagen, o se ve negro?
- [ ] **Sonido:** ¿se escucha el ping en el Inicio? ¿Y sobre el HDMI, con su sonido? ¿Se corta la imagen o el audio del HDMI? Probar también "El de la tele" (`tvaudiocontrol.playSound('WARNING')`, sin verificar).
- [ ] En el Inicio con la imagen en vivo: la imagen se va un instante para dejar oír el ping. ¿Molesta? ¿Aparece un ícono de mute?
- [ ] Desde Home Assistant, disparar el evento `sofadash_notify`. Si no llega, ¿el usuario vinculado es administrador?
- [ ] Timbre: elegirlo en Ajustes › Notificaciones, tocarlo, y OK para ver la cámara. Back vuelve a donde estaba.
- [ ] Restablecer de fábrica: vuelve a la configuración inicial.

## 0.4.5 · Protector de pantalla

Probado el 10 de diciembre de 2026: anda todo. Lo que sigue sin marcar es el detalle que no se midió.

- [ ] Ajustes › Protector de pantalla › Probar ahora. ¿Se lee bien a 3 m?
- [ ] Con una entrada HDMI de fondo: ¿se ve la imagen detrás, sin sonido? ¿Se lee la hora encima?
- [ ] Dejarlo aparecer solo. Con OK y con Back se va, y no abre ni cierra nada.
- [ ] **¿Aparece antes el protector de Samsung?** Si tapa al de Sofadash, anotar a los cuántos minutos.
- [ ] Dejarlo una hora: ¿sigue ahí, con la hora al día?

## 0.4.4 · Cámaras

Probado el 10 de diciembre de 2026: anda todo. Lo que sigue sin marcar es el detalle que no se midió.

- [ ] La tarjeta de una cámara muestra su miniatura. ¿Cuánto tarda en aparecer?
- [ ] OK la muestra a pantalla completa. ¿Cada cuánto cambia la imagen? ¿Se ve bien o estirada?
- [ ] Dejarla 10 minutos a pantalla completa: ¿sigue andando? (La clave de la cámara cambia cada 5 minutos.)
- [ ] Con la imagen del HDMI en vivo, la miniatura no la interrumpe ni hace lento el foco.

## 0.4.3 · La casa a medida

Probado el 10 de diciembre de 2026: anda todo. Lo que sigue sin marcar es el detalle que no se midió.

- [ ] Ajustes › Home Assistant › Qué se ve en el Inicio › Agregar: ¿cuánto tarda en aparecer la lista? ¿Faltan o sobran cosas?
- [ ] Juntar varias luces e interruptores en una tarjeta: OK prende y apaga todo junto.
- [ ] Mantener OK sobre una luz RGB: cambiar color, brillo y blancos.
- [ ] Poner la temperatura de adentro al lado del clima.
- [ ] Todas las apps: ¿queda un solo YouTube y abre bien? Si abre otra cosa, mantener OK y anotar el ID que aparece abajo, y el de los que quedaron ocultos.
- [ ] Anotar cualquier texto cortado.

## 0.4.2 · Vincular Home Assistant

- [ ] **Con el QR:** ¿aparece? ¿El celular abre la página?
- [ ] **Desde la tele:** Ajustes › Home Assistant › Vincular desde la tele. Si falla, sacarle una foto al mensaje.

## 0.4.1 · Vinculación, idiomas y configuración inicial

- [ ] **Vincular Home Assistant:** ¿aparece el QR? Si no, sacarle una foto al texto gris que sale debajo de "La tele no pudo mostrar el código". Dice en qué paso falló.
- [ ] Ajustes › Idioma y sistema: probar chino, japonés y ruso. ¿Se ven todas las letras, o aparecen cuadraditos?
- [ ] Ajustes › Idioma y sistema › Volver a hacerla paso a paso: recorrer los siete pasos.

## 0.4.0 · Home Assistant

- [ ] La app se instala y abre igual que antes. Es la primera versión con un servicio adentro (`tizen:service`).
- [ ] **Ajustes › Home Assistant › Vincular:** ¿aparece el QR? ¿Cuánto tarda? Si dice que la tele no pudo mostrar el código, anotarlo: el servicio no arrancó o no respondió.
- [ ] El celular abre la página del QR (mismo Wi-Fi).
- [ ] Poner la dirección de Home Assistant con IP y puerto. "Entrar con Home Assistant" lleva al login y vuelve a "Listo".
- [ ] La tele queda en "Conectado". En el Inicio aparecen luces, aire, cerraduras o cámaras.
- [ ] OK sobre una luz la prende en menos de 1 segundo. Un cambio hecho desde el celular se ve en la tele.
- [ ] Reiniciar Home Assistant: la tele avisa "sin conexión" y se reconecta sola.
- [ ] Cerrar y abrir Sofadash: la casa aparece enseguida. En el panel de diagnóstico, anotar el tiempo de Home Assistant (objetivo: 4 s).
- [ ] Apagar "Usar Home Assistant": el Inicio queda sin huecos.

## 0.3.6 · Fondos animados

- [ ] Temas Ondas y Campo: ¿el movimiento es fluido? ¿El foco se siente más lento que con el tema Sofadash, en Filas y en Grilla?
- [ ] Con el HDMI en vivo, la imagen sigue fluida y sin parpadeos.
- [ ] Al abrir una entrada con avisos (overlay), el fondo no tapa la imagen.
- [ ] Fondo quieto y liso, en Ajustes › Apariencia y temas. Si animado va lento, ¿quieto lo arregla?
- [ ] Dejarlo una hora: ¿sigue fluido?

## 0.3.5 · Temas, módulos y teclas

- [ ] Ajustes › Apariencia y temas: probar los seis temas a 3 m. ¿Alguno se lee mal o tiene colores que la tele deforma?
- [ ] El layout (Filas o Grilla) cambia sin cambiar el tema, y al revés.
- [ ] **TizenTube desde el Inicio o Todas las apps:** ¿abre TizenTube directo, se queda en la lista de TizenBrew o no abre? ¿Cuánto tarda?
- [ ] **Ajustes › Módulos de TizenBrew › Buscar módulos:** ¿aparecen los instalados o dice "TizenBrew no responde"? Probar recién prendida la tele y después de abrir TizenBrew una vez.
- [ ] Asignar una app a una tecla de color y probarla en el Inicio.

## 0.3.4 · Temas

- [ ] Ajustes › Apariencia y temas › Layout del Inicio: con Grilla, el Inicio es la grilla.
- [ ] En Grilla, la imagen de la entrada llena justo su tarjeta y se escucha con el foco encima.
- [ ] Con más de nueve apps fijadas, la grilla se desplaza y la imagen no se mueve. ↓ desde la última llega a Ajustes.
- [ ] El color de acento y el tema siguen igual al reabrir Sofadash.
- [ ] ↓ ↓ ↑ ↑ → ← → ← vuelve al tema Sofadash y al layout Filas.
- [ ] El foco se mueve igual de rápido que antes en todas las pantallas (cambió cómo mide las tarjetas).
- [ ] Mantener Back 5 segundos en el Inicio: ¿qué hace la tele? (Para saber si alguna vez puede ser un atajo.)

## 0.3.3 · Imagen flotante

- [ ] Ajustes › Entradas HDMI › Imagen flotante: al apagarla, la imagen chica desaparece en el momento y en el Inicio sigue en vivo.

## 0.3.2 · Vista previa, sonido y clima

- [ ] En el Inicio, recorrer la fila de apps hasta el final: ninguna tarjeta se corta y la imagen de la entrada no se mueve. ↑ llega a la entrada.
- [ ] Al entrar a Todas las apps y a Ajustes, la imagen pasa a chico arriba a la derecha. ¿Se ve un corte negro o se escucha un golpe de sonido al pasar?
- [ ] Ajustes › Entradas HDMI › Sonido de la vista previa: "Siempre" se escucha en todas las pantallas; "Al enfocar" y "Nunca", como dicen. Con "Siempre", abrir una app y volver.
- [ ] El ícono del clima se mueve fluido y el foco no se siente más lento que antes.

## 0.3.1 · Sin teclas de colores

- [ ] ↓ desde la fila del Inicio llega a Ajustes.
- [ ] ↑ ↑ ↓ ↓ ← → ← → muestra y oculta el panel de diagnóstico.
- [ ] Mantener Back en una pantalla vuelve un nivel y no cierra Sofadash.

## 0.3.0 · Apps fijadas y entradas

- [ ] **Mantener OK** sobre una app abre su menú; apretar y soltar la abre. Es la primera vez que se usa mantener OK en la tele.
- [ ] Fijar, quitar, mover y ocultar se ven en el Inicio y quedan guardados al reabrir.
- [ ] Con más apps fijadas de las que entran, la fila se desplaza y el video no se mueve.
- [ ] Mantener OK sobre la entrada permite ponerle "PS5".
- [ ] **Apagar la PS5** con Sofadash abierto y esperar 30 segundos: ¿la tarjeta se achica y dice "Sin señal"? Si queda grande y negra, abrir el panel de diagnóstico (↑ ↑ ↓ ↓ ← → ← →) y sacarle una foto: el panel dice qué informa la tele de cada HDMI.
- [ ] Lo mismo con la PS5 en modo reposo.

## 0.2.1 · Reloj y clima

- [ ] Ajustes › Reloj y clima: cambiar entre 24 y 12 horas se ve en el Inicio.
- [ ] Ciudad: escribir las primeras letras muestra resultados. Si dice "No se pudo buscar", la tele no acepta el certificado de Open-Meteo o no tiene internet: anotarlo.
- [ ] La temperatura aparece en el Inicio a los pocos segundos, y al instante en la siguiente apertura.
- [ ] Celsius y Fahrenheit cambian el valor.
- [ ] Al instalar encima de la 0.2.0 se conservan los ajustes.

## 0.2 · Inicio usable

Se confirmó el 9 de diciembre de 2026 que funciona todo como se esperaba. Quedan sin anotar los tiempos de arranque y las preguntas.

La pantalla de prueba de la 0.1 ya no existe: este bloque incluye lo que faltaba verificar de la fase 0.

**Arranque**

- [ ] La .wgt se instala y abre en el Inicio.
- [ ] ↑ ↑ ↓ ↓ ← → ← → muestra los tiempos. Foto en la primera apertura y en la segunda (la segunda arranca con lo guardado). Metas: DOM 600 ms, primer pintado 1.500 ms.
- [ ] La letra es Inter: el "1" del reloj tiene bandera y no lleva base. Si se ve distinta, no cargó desde la .wgt.

**Control**

- [ ] Flechas por el Inicio, entrar a Todas las apps y a Ajustes (abajo a la derecha), Back al Inicio y Back otra vez para salir. El cierre usa `getCurrentApplication().exit()`, que la sonda no probó.
- [ ] Al volver de una pantalla o de una app, el foco queda donde estaba.

**Apps**

- [ ] Todas las apps muestra las tuyas, con ícono, y ninguna de sistema. Anotar las que falten o sobren.
- [ ] Moonlight y Jellyfin abren desde el Inicio.

**Entrada HDMI**

- [ ] La imagen queda justo adentro de la tarjeta, con la franja abajo a la vista.
- [ ] Se escucha solo con el foco encima y se calla al salir. ¿Aparece el ícono de mute de la tele?
- [ ] OK abre la entrada a pantalla completa, con sonido, y Back vuelve.
- [ ] En Ajustes › HDMI directo: OK abre el visor de la tele. ¿Con qué tecla se vuelve?

**Mute (RNF-15)**

- [ ] Con la tele sonando: al salir, abrir una app o abrir la entrada, la tele sigue sonando.
- [ ] Con la tele muteada antes de abrir: nunca suena.
- [ ] Apretar mute del control mientras se escucha la entrada: sigue muda al mover el foco y al salir.
