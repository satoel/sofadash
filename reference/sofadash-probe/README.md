# Sofadash Probe 0.1.1

Sonda para probar en la tele, antes de escribir Sofadash, las dos cosas que son requisito:

1. Que se puedan **listar y abrir las apps nativas** (Moonlight, YouTube, Jellyfin, etc.).
2. Que el arranque entre en **3 a 4 segundos**.

La misma página corre de dos formas: como módulo de TizenBrew y como app propia (.wgt). Así se comparan las dos con números.

## Novedades de la 0.1.1

- **Filtro de apps del sistema:** oculta las que no tienen nombre y las de `org.tizen.*`, `com.samsung.*` y `adplatform.*`. Netflix, Internet y similares siguen visibles aunque tengan ese prefijo. **Verde** muestra u oculta las del sistema.
- **Arriba de todo:** primero las entradas HDMI (las que tienen señal, primero) y después Moonlight, YouTube, Jellyfin, Spotify, Netflix y TizenBrew.
- **Nombre de cada entrada como lo muestra Samsung:** si la tele reconoce el equipo (por ejemplo, "PS5") o le pusiste un nombre, aparece ese nombre. Si es genérico ("HDMI 1", "Dispositivo desconocido"), se muestra el puerto.
- **Pruebas de HDMI (solo en la versión .wgt):**
  - **Vista previa:** al pasar el foco por una entrada, a los 0,4 s aparece la imagen en vivo en el recuadro de la izquierda, sin sonido.
  - **OK sobre una entrada:** pasa directo a esa entrada con el visor nativo de la tele. Es el camino sin lag agregado.
  - **Azul sobre una entrada:** muestra el HDMI a pantalla completa dentro de Sofadash. A los 3 s aparece un aviso de prueba ("Tocaron el timbre"). **Back** o **Azul** para volver.

## Qué probar con la Play (versión .wgt)

1. Prendé la PS5 y abrí Sofadash Probe 0.1.1.
2. Fijate el nombre de la entrada: ¿dice "PS5" (o el nombre que ves en el menú de fuentes de Samsung)?
3. Dejá el foco en la PS5: ¿aparece la imagen en el recuadro? ¿En cuánto tiempo (dice los ms abajo)?
4. Apretá **OK**: ¿pasa a la Play en pantalla completa como si la eligieras desde el menú de fuentes?
5. Volvé a Sofadash Probe desde Recientes, poné el foco en la PS5 y apretá **Azul**: ¿se ve la Play a pantalla completa? ¿Aparece el aviso encima a los 3 s? ¿Se escucha el sonido?
6. **Comparar el lag:** filmá en cámara lenta (240 fps si tu celu lo permite) el joystick y la pantalla mientras apretás un botón que tenga respuesta inmediata en pantalla (por ejemplo, mover el cursor en el menú de la PS5). Hacelo 5 veces en modo nativo (paso 4) y 5 veces dentro de Sofadash (paso 5). Contá los cuadros entre que el dedo baja el botón y la pantalla cambia. A 240 fps, cada cuadro son unos 4 ms.
7. Mirá también si en el modo dentro de Sofadash la tele muestra o permite el **Modo Juego** (Configuración › General › Administrador de dispositivos externos › Modo Juego).

## Qué prueba

| Prueba | Módulo TizenBrew | App propia (.wgt) |
| --- | --- | --- |
| `tizen` disponible en la página | Se espera que **no** | Se espera que **sí** |
| Listar apps (`getAppsInfo`) | Desde el servicio del módulo | Desde la página |
| Abrir apps | Servicio (`tizen.application.launch`) o REST de la tele (puerto 8001) | Página (`tizen.application.launch`) o REST |
| Leer el ícono de otra app | El servicio lee el archivo | La página carga la ruta directa |
| Servidor accesible desde la red | `http://IP-DE-LA-TELE:8099/report` | No aplica |
| Tiempos de la página | Primer pintado, DOM listo, load | Igual |

## Opción A: como módulo de TizenBrew

1. Subí esta carpeta (sin `wgt/` ni `sofadash-probe.wgt`) a un repo público de GitHub, por ejemplo `tu-usuario/sofadash-probe`.
2. En TizenBrew: **Module Manager → Add GitHub module** y escribí `tu-usuario/sofadash-probe`.
3. Abrí **Sofadash Probe** desde la lista de módulos.
4. Probá abrir 2 o 3 apps con OK. Con la tecla amarilla cambiás de método (servicio o REST).
5. Desde el celular, en la misma red, abrí `http://IP-DE-LA-TELE:8099/report` y copiá el JSON.

jsDelivr guarda en caché la rama por varias horas. Si cambiás algo, creá un tag y agregá el módulo como `tu-usuario/sofadash-probe@v0.1.1`.

## Opción B: como app propia (.wgt)

1. Instalá `sofadash-probe.wgt` (si ya tenías la 0.1.0, se reemplaza) con Apps2Samsung → **Custom WGT File**, igual que instalaste Moonlight.
2. Si el instalador pide un paquete firmado, firmalo con Tizen Studio: `tizen package -t wgt -s TU_PERFIL -- wgt/`.
3. Abrila desde Recientes y repetí la prueba de abrir apps. En este modo el reporte queda en pantalla: sacale una foto.

## Cómo medir el arranque

Cronometrá con el celular desde que apretás OK hasta que se ve la lista de apps. Hacé cada medición 3 veces.

| Escenario | Cómo |
| --- | --- |
| Frío, módulo | Configurá Sofadash Probe como autolaunch en TizenBrew. Cerrá TizenBrew, abrilo y cronometrá. |
| Tibio, módulo | Con Sofadash Probe abierto, apretá Home y volvé a TizenBrew desde Recientes. |
| Frío, .wgt | Cerrá la app y abrila desde Recientes. |
| Tibio, .wgt | Home y volver desde Recientes. |

Anotá también los tiempos que muestra la columna izquierda.

## Qué hace cada archivo

- `package.json`: declaración del módulo para TizenBrew (`packageType: app`, `serviceFile`).
- `service.js`: corre en el servicio Node.js de TizenBrew. Solo usa módulos nativos de Node (TizenBrew no le pasa dependencias a los módulos). Abre el puerto 8099.
- `app/index.html`: la página. Si hay `tizen` la usa directo; si no, le habla al servicio.
- `wgt/`: la misma página empaquetada como app propia con los permisos `application.launch`, `internet` y `tv.inputdevice`.
