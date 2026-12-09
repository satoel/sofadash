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

- [ ] La .wgt se instala y abre.
- [ ] El foco se mueve con las flechas y Back sale de la app.
- [ ] Las cuatro teclas de colores llegan.
- [ ] DOM listo en menos de 600 ms (se muestra en pantalla en el modo debug).
