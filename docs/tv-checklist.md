# Pruebas en la tele

Lo que falta verificar en la TU7100. Cada entrega que necesite la tele agrega su bloque. Lo confirmado sale de acá y pasa a `docs/platform-notes.md`; lo de versiones anteriores que anda está en el historial de este archivo.

Cómo instalar: Apps2Samsung › Custom WGT File › `dist/sofadash.wgt` (la Host PC IP del Developer Mode es la de la computadora con Apps2Samsung).

## 0.5.1 · Pantalla Casa

- [ ] Casa, al lado de Ajustes en el Inicio: ¿están todos los ambientes? ¿Falta o sobra algo en alguno?
- [ ] ¿Cuánto tarda en abrir la primera vez? ¿El foco se siente rápido al recorrer los ambientes?
- [ ] OK prende y apaga. Mantener OK abre el panel, y Back vuelve al mismo lugar.
- [ ] "Apagar luces y clima" apaga el ambiente, y no los enchufes.
- [ ] Ajustes › Home Assistant › Elegir ambientes: sacar uno y cambiar el orden.
- [ ] **Campanita con cámara:** con un usuario que no sea administrador, crear una notificación con `<!-- sofadash camera=camera.entrada duration=20 -->` al final del mensaje. Se ve la cámara y dura 20 segundos. ¿En la página de Home Assistant el comentario queda oculto?
- [ ] Alarma: elegirla en Ajustes › Notificaciones, si hay una.
- [ ] **Logo:** ¿el ícono nuevo se ve bien en el menú de apps de la tele? Al abrir Sofadash, ¿aparece el logo centrado un instante, sin parpadeo antes del Inicio?

## De versiones anteriores

- [ ] **Lag del HDMI:** filmar en cámara lenta (240 fps) un botón y la reacción en pantalla, en overlay y en directo. Comparar la cantidad de cuadros.
- [ ] **CEC en overlay:** ¿el control de la tele sigue manejando el dispositivo, o las teclas solo llegan a Sofadash?
- [ ] **Volver del modo directo:** ¿con qué tecla se vuelve a Sofadash? ¿Recuerda el foco?
- [ ] **Ícono de mute:** al silenciar la vista previa, ¿aparece uno en pantalla?
- [ ] **`localStorage`:** ¿sobrevive a desenchufar la tele?
- [ ] **Protector de Samsung:** ¿aparece antes que el de Sofadash? ¿A los cuántos minutos?
- [ ] **Una hora abierto**, con un tema animado: ¿sigue fluido y con la hora al día?

## Para la 1.0

- [ ] Tiempos del panel de diagnóstico, en la primera apertura y en la segunda. Metas: DOM 600 ms, primer pintado 1.500 ms, Home Assistant 4 s.
