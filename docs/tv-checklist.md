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

## Fase 0 (0.1)

Abrir Sofadash: aparece una pantalla de prueba con una fila y una grilla.

- [ ] La .wgt se instala y abre.
- [ ] El foco se mueve con las flechas por la fila y la grilla, y Back sale de la app. El cierre usa `getCurrentApplication().exit()`, que la sonda no probó.
- [ ] Las cuatro teclas de colores llegan: abajo aparece un ✓ al lado de cada una.
- [ ] DOM listo en menos de 600 ms: se ve arriba a la derecha. Anotar el número con la app recién instalada y en otras dos aperturas.
- [ ] Mantener azul 1 segundo muestra los tiempos de arranque (y los vuelve a ocultar). Sacarle una foto.
- [ ] OK sobre la tarjeta HDMI 2 muestra la imagen en vivo adentro de la tarjeta, sin tapar el borde; OK otra vez la saca. **Se escucha** el sonido de la entrada: el mute llega en la fase 1.
