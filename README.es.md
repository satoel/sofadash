<div align="center">

<picture>
  <source media="(prefers-color-scheme: light)" srcset="design/logo/sofadash-logo-horizontal-claro.svg">
  <img src="design/logo/sofadash-logo-horizontal-oscuro.svg" alt="Sofadash" width="360">
</picture>

**Tu casa y tu tele, desde el sillón.**

Un launcher minimalista para teles Samsung Tizen: tus apps, las entradas HDMI en vivo y Home Assistant, todo con el control remoto.

[English](README.md) · **Español**

[![CI](https://github.com/satoel/sofadash/actions/workflows/ci.yml/badge.svg)](https://github.com/satoel/sofadash/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/satoel/sofadash)](https://github.com/satoel/sofadash/releases/latest)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

![Inicio de Sofadash](docs/images/es/home.png)

</div>

> [!NOTE]
> Sofadash está en beta. Está hecho y probado en una sola tele, una Samsung TU7100 (2020, Tizen 5.5). Debería andar en Tizen 5.5 o posterior, pero todavía nadie lo probó en otros modelos. [Contanos cómo te fue](https://github.com/satoel/sofadash/issues).

## Qué hace

| | |
|---|---|
| 📺 **HDMI en vivo** | Ves tu consola, PC o decodificador en vivo en el Inicio, y en chico mientras recorrés el resto de Sofadash. Elegís cuándo se escucha. |
| 🚀 **Tus apps** | Fijá, ordená y ocultá apps. Sin publicidad ni recomendaciones. |
| 🧩 **TizenBrew** | Sus módulos, como TizenTube, aparecen como una app más. *Experimental.* |
| 🏠 **Home Assistant** | Luces, aire, cámaras, cerraduras y escenas en el Inicio. Elegís, agrupás y ordenás lo que se ve. Se vincula con un QR y el celular. Es opcional. |
| 🎨 **Temas** | Ocho, dos de ellos con fondo en movimiento. También elegís el color de acento. |
| 🧱 **Layouts** | Filas o grilla. Cualquier tema va con cualquier layout. |
| 💤 **Protector de pantalla** | Hora, temperatura y notificaciones de Home Assistant, sobre el tema o una entrada HDMI en vivo. |
| 🌤️ **Reloj y clima** | Íconos del clima animados, Celsius o Fahrenheit, 12 o 24 horas. |
| 🌍 **Seis idiomas** | Español, inglés, chino, japonés, alemán y ruso. |
| ⚡ **Rápido** | Primera imagen en cerca de un segundo, en una tele económica de 2020. |
| 🔒 **Privado** | Sin cuentas ni telemetría. |

| Layout Grilla | Tema Ondas |
|---|---|
| ![Layout Grilla](docs/images/es/grid.png) | ![Tema Ondas](docs/images/es/waves.png) |
| **Tema Campo** | **Temas y layouts** |
| ![Tema Campo](docs/images/es/field.png) | ![Selector de temas](docs/images/es/themes.png) |

<sub>Las capturas son del simulador de desarrollo, con datos de ejemplo.</sub>

## Instalación

Necesitás la tele y una computadora en la misma red. Lleva unos diez minutos, y el modo desarrollador se configura una sola vez.

### 1. Activá el modo desarrollador en la tele

1. Averiguá la IP de tu computadora, por ejemplo `192.168.0.50`.
2. En la tele, abrí **Apps** y marcá **1 2 3 4 5** con el control. Si tu control no tiene números, usá el teclado numérico en pantalla.
3. Poné **Developer mode** en **On** y escribí la IP de tu computadora en **Host PC IP**.
4. Mantené apretado el botón de encendido hasta que la tele se reinicie. No alcanza con apagarla y prenderla.

> [!TIP]
> Si usás TizenBrew, su Host PC IP es `127.0.0.1`. Cambiala por la de tu computadora para instalar Sofadash, y después volvé a ponerla como estaba.

### 2. Instalá Sofadash

1. Bajá `sofadash.wgt` de la [última versión](https://github.com/satoel/sofadash/releases/latest).
2. Instalá [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) en la computadora y abrilo.
3. Elegí tu tele, después **Custom WGT File**, y seleccioná `sofadash.wgt`. Apps2Samsung lo firma solo.
4. Abrí **Sofadash** en la tele.

Para actualizar, repetí este paso con el archivo nuevo. Tu configuración se mantiene.

### 3. Primeros pasos

<img src="docs/images/es/setup.png" alt="Primer paso: elegir el idioma" width="560">

Sofadash te guía para elegir idioma, ciudad, hora, tema, layout, entradas HDMI y Home Assistant. Lo podés omitir y cambiar todo después en **Ajustes**.

### 4. Vinculá Home Assistant (opcional)

<img src="docs/images/es/link.png" alt="Vincular Home Assistant con un código QR" width="560">

1. En la tele, andá a **Ajustes › Home Assistant › Vincular Home Assistant**.
2. Escaneá el QR con el celular, en el mismo Wi-Fi.
3. Poné la dirección de tu Home Assistant, mejor con IP: `192.168.0.10:8123`.
4. Entrá con tu usuario, como siempre.

¿No tenés el celular a mano o no aparece el QR? Elegí **Vincular desde la tele** y escribí tu usuario y contraseña con el control. La contraseña no se guarda.

Conviene usar un usuario que no sea administrador: la tele queda con sus permisos.

### 5. Que la tele arranque en Sofadash (opcional)

En la configuración de la tele, activá **Autoejecutar última app**. Si lo último que usaste fue Sofadash, la tele va a arrancar ahí.

## Cómo se usa

| Para | Hacé esto |
|---|---|
| Abrir algo | **OK** |
| Fijar, mover u ocultar una app | Mantené **OK** sobre ella |
| Ponerle nombre a una entrada | Mantené **OK** sobre ella |
| Prender o apagar una luz o el aire | **OK** sobre su tarjeta |
| Cambiar color, brillo o temperatura, o abrir una cerradura | Mantené **OK** sobre su tarjeta |
| Ver una cámara a pantalla completa | **OK** sobre su tarjeta |
| Elegir qué se ve de tu casa | **Ajustes › Home Assistant › Qué se ve en el Inicio** |
| Abrir Ajustes | **Ajustes**, abajo a la derecha del Inicio |
| Volver | **Back** |
| Ver el diagnóstico | **↑ ↑ ↓ ↓ ← → ← →** |
| Volver al tema y al layout originales | **↓ ↓ ↑ ↑ → ← → ←** |

Las teclas de colores son atajos opcionales. Elegí qué hacen en **Ajustes › Teclas de colores**.

## Si algo no anda

| Problema | Probá esto |
|---|---|
| Apps2Samsung no encuentra la tele | Fijate que la Host PC IP sea la de tu computadora, y reiniciá la tele manteniendo el botón de encendido. |
| No aparece el QR | Usá **Vincular desde la tele**. Para ayudarnos a arreglarlo, sacale una foto al texto gris que sale debajo del mensaje y [abrí un issue](https://github.com/satoel/sofadash/issues): dice qué paso falló. |
| La tele no encuentra Home Assistant | Usá la IP en vez de un nombre como `homeassistant.local`. |
| Va lento | Poné el fondo en **Quieto** o **Liso** en **Ajustes › Apariencia y temas**, o elegí un tema sin movimiento. |
| El HDMI tiene retraso al jugar | Elegí **HDMI directo** en **Ajustes › Entradas HDMI**. |

## Lo que viene

- [x] Apps, HDMI en vivo, temas, layouts e idiomas
- [x] Home Assistant en el Inicio, a tu medida
- [x] Pantalla Casa, por ambientes
- [x] Avisos sobre el HDMI: timbre, cámara y tus automatizaciones
- [ ] Temas de la comunidad, desde GitHub o una URL

## Privacidad

Sofadash no tiene servidores, cuentas ni telemetría. Solo se comunica con:

- **Tu Home Assistant**, si lo vinculás. La clave de acceso queda en la tele.
- **[Open-Meteo](https://open-meteo.com)**, si elegís una ciudad, con sus coordenadas redondeadas a 1 km, más o menos.

## Desarrollo

Necesitás Node 22 o posterior.

```bash
git clone https://github.com/satoel/sofadash.git
cd sofadash
npm install
npm run dev        # simulador en el navegador: flechas, Enter, Backspace, 1-4 = teclas de colores
npm run wgt        # arma dist/sofadash.wgt
npm test           # tests unitarios
npx playwright install chromium
npm run e2e        # tests de punta a punta
```

Está hecho con TypeScript, Preact y esbuild, para el Chromium 69 de la tele. Todo lo que toca Tizen está en [`app/src/platform`](app/src/platform), así que el resto corre en cualquier navegador.

Los temas son datos, nunca código: mirá [`themes/`](themes) y la [guía de temas](docs/themes.md). El resto de la documentación está en [`docs/`](docs).

## Créditos

- [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung), [TizenBrew](https://github.com/reisxd/TizenBrew) y [AeroTizen](https://github.com/helalaou/AeroTizen), por abrir el camino.
- [Norigin Spatial Navigation](https://github.com/NoriginMedia/Norigin-Spatial-Navigation) y [home-assistant-js-websocket](https://github.com/home-assistant/home-assistant-js-websocket).
- Datos del clima de [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0). Tipografía [Inter](https://rsms.me/inter/) (OFL).

## Licencia

[MIT](LICENSE)

<sub>Sofadash es un proyecto independiente. No tiene relación con Samsung, Home Assistant ni las demás marcas mencionadas.</sub>
