# Atrio Probe

Sonda para probar en la tele, antes de escribir Atrio, las dos cosas que son requisito:

1. Que se puedan **listar y abrir las apps nativas** (Moonlight, YouTube, Jellyfin, etc.).
2. Que el arranque entre en **3 a 4 segundos**.

La misma página corre de dos formas: como módulo de TizenBrew y como app propia (.wgt). Así se comparan las dos con números.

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

1. Subí esta carpeta (sin `wgt/` ni `atrio-probe.wgt`) a un repo público de GitHub, por ejemplo `tu-usuario/atrio-probe`.
2. En TizenBrew: **Module Manager → Add GitHub module** y escribí `tu-usuario/atrio-probe`.
3. Abrí **Atrio Prwobe** desde la lista de módulos.
4. Probá abrir 2 o 3 apps con OK. Con la tecla amarilla cambiás de método (servicio o REST).
5. Desde el celular, en la misma red, abrí `http://IP-DE-LA-TELE:8099/report` y copiá el JSON.

jsDelivr guarda en caché la rama por varias horas. Si cambiás algo, creá un tag y agregá el módulo como `tu-usuario/atrio-probe@v0.1.1`.

## Opción B: como app propia (.wgt)

1. Instalá `atrio-probe.wgt` con Apps2Samsung → **Custom WGT File**, igual que instalaste Moonlight.
2. Si el instalador pide un paquete firmado, firmalo con Tizen Studio: `tizen package -t wgt -s TU_PERFIL -- wgt/`.
3. Abrila desde Recientes y repetí la prueba de abrir apps. En este modo el reporte queda en pantalla: sacale una foto.

## Cómo medir el arranque

Cronometrá con el celular desde que apretás OK hasta que se ve la lista de apps. Hacé cada medición 3 veces.

| Escenario | Cómo |
| --- | --- |
| Frío, módulo | Configurá Atrio Probe como autolaunch en TizenBrew. Cerrá TizenBrew, abrilo y cronometrá. |
| Tibio, módulo | Con Atrio Probe abierto, apretá Home y volvé a TizenBrew desde Recientes. |
| Frío, .wgt | Cerrá la app y abrila desde Recientes. |
| Tibio, .wgt | Home y volver desde Recientes. |

Anotá también los tiempos que muestra la columna izquierda.

## Qué hace cada archivo

- `package.json`: declaración del módulo para TizenBrew (`packageType: app`, `serviceFile`).
- `service.js`: corre en el servicio Node.js de TizenBrew. Solo usa módulos nativos de Node (TizenBrew no le pasa dependencias a los módulos). Abre el puerto 8099.
- `app/index.html`: la página. Si hay `tizen` la usa directo; si no, le habla al servicio.
- `wgt/`: la misma página empaquetada como app propia con los permisos `application.launch`, `internet` y `tv.inputdevice`.
