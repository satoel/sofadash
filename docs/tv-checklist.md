# Pruebas en la tele

Lo que falta verificar en la TU7100. Cada entrega que necesite la tele agrega su bloque. Lo confirmado sale de acá y pasa a `docs/platform-notes.md`; lo de versiones anteriores que anda está en el historial de este archivo.

Cómo instalar: Apps2Samsung › Custom WGT File › `dist/sofadash.wgt` (la Host PC IP del Developer Mode es la de la computadora con Apps2Samsung).

## 0.7.1 · Ajustes con scroll, sin quedar debajo de las pestañas

- [ ] **Apariencia y temas:** bajar con ↓ desde el primer tema. ¿Pasa por todos los temas, los colores y el fondo, y llega a Filas y Grilla, que suben y se ven enteras arriba de la barra? Recién con ↓ desde Filas o Grilla, ¿llega a las pestañas?
- [ ] **Nada tapado:** mientras se baja, ¿alguna tarjeta queda pisada por la barra de pestañas o cortada abajo? Con ↑ desde las pestañas, ¿vuelve al contenido y sube hasta el principio?
- [ ] **Las demás secciones:** Entradas HDMI, Home Assistant, Notificaciones, Idioma y sistema y Pantallas. ¿Se recorren enteras con ↓, con la tarjeta con el foco siempre a la vista?
- [ ] **Con un tema de la comunidad instalado:** sale el bloque "Tema de la comunidad" abajo. ¿Se llega a "Quitar el tema" y a los layouts?

## 0.7.0 · Pantallas al costado, pestañas y layouts

Antes: Home Assistant vinculado con ambientes (para que aparezca Casa) y Moonlight prendido (para Juegos de la PC).

- [ ] **Del borde a la de al lado:** en el Inicio, ir a la tarjeta de más a la derecha y apretar →. ¿Pasa a Casa? ¿Y ← desde la de más a la izquierda pasa a Apps? Desde el medio de una fila, ← y → tienen que moverse dentro de la fila, sin cambiar de pantalla.
- [ ] **Flechas:** ¿se ven a los costados, semitransparentes, con el nombre de la pantalla que viene, sin tapar tarjetas?
- [ ] **Pestañas:** con ↓ desde la última fila, ¿llega a las pestañas y no a una tarjeta de costado? ¿La pestaña actual se distingue? OK en otra pestaña: ¿cambia de pantalla y el foco sigue en las pestañas?
- [ ] **Pestañas en las otras pantallas:** en Apps, Casa, Juegos de la PC y Ajustes la barra de pestañas está abajo. ¿Se ve la última fila entera, sin quedar tapada por la barra? En Ajustes: ¿entra el menú de la izquierda entero?
- [ ] **Muchas pestañas:** con todas las pantallas y 2 o 3 propias, ¿entran las pestañas en una línea?
- [ ] **Ajustes › Pantallas:** mover Casa antes del Inicio, ocultar Apps, agregar una pantalla, ponerle nombre, elegir módulos y columnas, y probar un layout. ¿Todo se ve al volver, en el orden elegido?
- [ ] **Layout de un tema:** instalar el tema Cine (o el que tenga layouts) y elegir `ejemplo.cine/cartelera` en el Inicio y en una pantalla propia. Quitar el tema: ¿vuelven a Filas o a sus módulos sin romperse?
- [ ] **Lo de antes sigue:** Back desde Apps, Casa o Ajustes vuelve al Inicio. Los atajos (↓ ↓ ↑ ↑ → ← → ←) siguen andando. Los menús que se abren desde una tarjeta (mantener OK) no muestran pestañas.

## 0.6.3 · Margen de las pantallas de Moonlight, Jellyfin y temas

Antes: Moonlight y Jellyfin prendidos en Ajustes.

- [ ] **Moonlight:** Ajustes › Moonlight › buscar la PC. ¿El teclado entra entero, con el mismo margen que Ajustes? ¿Siguiente queda al lado del teclado, del ancho de un botón?
- [ ] **Escribir largo:** escribir una dirección de más de 30 letras. ¿Se ve lo último que se escribió y el texto no pisa el botón Siguiente?
- [ ] **Jellyfin:** Ajustes › Jellyfin › usuario y contraseña, y Quick Connect. ¿Mismo margen?
- [ ] **Temas:** Ajustes › Apariencia y temas › Instalar tema › escribir la dirección. ¿Mismo margen?
- [ ] **Juegos y Jellyfin en el Inicio:** abrir "Juegos de la PC" y Jellyfin. ¿El título y la grilla quedan separados del borde, y la última fila entra?
- [ ] **Lo de antes sigue:** el teclado de Home Assistant (Vincular con usuario y contraseña) y el de nombre de una entrada HDMI se ven igual que antes, salvo el botón más angosto.

## 0.6.2 · Modo ambiente con la casa y revisión de código

Antes: Home Assistant vinculado, con alguna luz prendida y, si hay, una puerta o cerradura. Ajustes › Protector de pantalla prendido (bajar los minutos para no esperar).

- [ ] **La casa:** dejar la tele sin tocar. ¿Abajo a la izquierda aparecen las luces por ambiente y las puertas? Prender o apagar una luz desde el celular: ¿cambia en unos segundos?
- [ ] **Volver:** cualquier tecla vuelve a la pantalla de antes. Si era Casa, ¿sigue mostrando los ambientes?
- [ ] **Apagado:** Ajustes › Home Assistant › "Casa en modo ambiente" apagado. ¿El protector queda como antes, solo con hora y clima?
- [ ] **Navegación (ADR-016):** moverse por el Inicio, Apps, Ajustes y Casa, rápido y con OK mantenido. ¿El foco va a donde debe, sin saltos raros?
- [ ] **Lo de antes sigue:** vincular por QR, instalar un tema por QR y el timbre en HDMI directo (0.6.1).

## 0.6.1 · Avisos en HDMI directo

Antes: Home Assistant vinculado, el timbre elegido en Ajustes › Notificaciones (con su cámara) y una entrada en modo directo (Ajustes › Entradas HDMI › "Al abrir una entrada" › Directo). "Avisos importantes en modo directo" prendido.

- [ ] **Se arma:** abrir la entrada. ¿Se abre igual de rápido que antes (menos de 3 segundos)?
- [ ] **Timbre:** con la entrada en pantalla, tocar el timbre (o prender el sensor desde Home Assistant). ¿Sofadash vuelve al frente con la cámara grande, el aviso y la entrada en el recuadro? ¿Cuánto tarda?
- [ ] **El recuadro:** ¿se ve la entrada en vivo? ¿Suena o queda muda (según Ajustes › Entradas HDMI › sonido)?
- [ ] **Volver:** OK en "Volver a …". ¿Vuelve a la entrada en modo directo? Tocar el timbre otra vez: ¿interrumpe de nuevo?
- [ ] **Una sola vez:** después de volver, ¿aparece el mismo timbre repetido como notificación?
- [ ] **Alarma y prioridad alta:** disparar la alarma y mandar un `sofadash_notify` con `priority: high`. ¿Interrumpen? Uno sin prioridad, ¿no interrumpe?
- [ ] **Un rato largo:** dejar la entrada 30 minutos o más y tocar el timbre. ¿Sigue andando el servicio?
- [ ] **Apagado:** con el interruptor apagado, el timbre no interrumpe.
- [ ] **Salir por el menú de la tele:** con la entrada abierta, ir a otra app desde el menú de la tele y tocar el timbre. Anotar qué pasa.

## 0.6.0 · Temas de la comunidad

Antes: un tema publicado en un repo de GitHub con un tag (sirve copiar `examples/tema-cine`).

- [ ] **Desde el celular:** Ajustes › Apariencia y temas › Instalar tema. Escanear el QR, pegar `usuario/repo@1.0.0`. ¿Se instala y "Usar ahora" lo pone?
- [ ] **jsDelivr desde la tele:** ¿los pedidos a `cdn.jsdelivr.net` y `data.jsdelivr.com` andan desde la `.wgt`? Sin `@versión`, ¿toma el tag más nuevo?
- [ ] **Con el teclado:** "Escribir en la tele" con la misma dirección.
- [ ] **Un `.zip`:** el enlace al zip de un release o de un tag.
- [ ] **Un tema roto:** por ejemplo, con `url()` en el CSS. ¿Dice qué está mal y no instala nada?
- [ ] **Usarlo un rato:** fondo animado, opción de acento, Inicio y Ajustes. ¿Fluido y legible?
- [ ] **Sin internet:** desenchufar el router y reiniciar Sofadash. ¿Sigue el tema?
- [ ] **Versión nueva:** subir un tag `1.0.1` y apretar "Buscar una versión nueva". ¿La ofrece y se actualiza?
- [ ] **Quitar el tema:** ¿vuelve el tema Sofadash y la tele queda como antes?

## 0.5.2 · Jellyfin y Moonlight

Antes: Moonlight 1.15 o más nueva (la de Ndriqim Lahu) instalada y emparejada con la PC; Sunshine prendido en la PC.

- [ ] **Jellyfin, Quick Connect:** Ajustes › Jellyfin › Entrar con Quick Connect. Aprobar el código desde otro Jellyfin. Aparece la tarjeta en el Inicio.
- [ ] **Jellyfin, contraseña:** lo mismo con usuario y contraseña. Una contraseña mal dice "No es correcto".
- [ ] **Pedidos desde la tele:** ¿Jellyfin y `serverinfo` de Sunshine contestan sin CORS desde la `.wgt`? Si no, la pantalla dice "Sin conexión".
- [ ] **Pósters y progreso** en "Seguir viendo" y "Agregado hace poco".
- [ ] **Reproductor, archivo tal cual:** una película en H.264 o HEVC. ¿Arranca donde quedó? OK pausa, izquierda y derecha saltan.
- [ ] **Reproductor, HLS:** un archivo que la tele no reproduzca tal cual (por ejemplo, con audio DTS). ¿Pasa solo al convertido?
- [ ] **Progreso en Jellyfin:** después de ver un rato y volver, ¿"Seguir viendo" se actualizó, en la tele y en Jellyfin?
- [ ] **HDMI durante el reproductor:** con una entrada en vivo en el Inicio, ¿se corta mientras suena Jellyfin y vuelve al salir?
- [ ] **Moonlight, buscar la PC:** Ajustes › Moonlight › Buscar la PC, con el usuario y la contraseña de Sunshine. ¿Aparecen los juegos con portada?
- [ ] **Abrir un juego:** ¿Moonlight arranca directo en ese juego? ¿Y "Todo en Moonlight" abre la lista de la PC?
- [ ] **Prender la PC:** con la PC apagada, elegir el botón de Wake on LAN en Ajustes › Moonlight y apretar "Prender la PC". ¿Pasa a "PC prendida"?
- [ ] **Apagados de fábrica:** después de "Olvidar", ¿el Inicio queda como antes?

## De versiones anteriores

- [ ] **Campanita con cámara:** con un usuario que no sea administrador, crear una notificación con `<!-- sofadash camera=camera.entrada duration=20 -->` al final del mensaje. Se ve la cámara y dura 20 segundos. ¿En la página de Home Assistant el comentario queda oculto?
- [ ] **Alarma:** elegirla en Ajustes › Notificaciones y dispararla.
- [ ] **Lag del HDMI:** filmar en cámara lenta (240 fps) un botón y la reacción en pantalla, en overlay y en directo. Comparar la cantidad de cuadros.
- [ ] **CEC en overlay:** ¿el control de la tele sigue manejando el dispositivo, o las teclas solo llegan a Sofadash?
- [ ] **Volver del modo directo:** ¿con qué tecla se vuelve a Sofadash? ¿Recuerda el foco?
- [ ] **Ícono de mute:** al silenciar la vista previa, ¿aparece uno en pantalla?
- [ ] **`localStorage`:** ¿sobrevive a desenchufar la tele?
- [ ] **Protector de Samsung:** ¿aparece antes que el de Sofadash? ¿A los cuántos minutos?
- [ ] **Una hora abierto**, con un tema animado: ¿sigue fluido y con la hora al día?

## Para la 1.0

- [ ] Tiempos del panel de diagnóstico, en la primera apertura y en la segunda. Metas: DOM 600 ms, primer pintado 1.500 ms, Home Assistant 4 s.
