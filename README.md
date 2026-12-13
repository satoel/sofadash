<div align="center">

<picture>
  <source media="(prefers-color-scheme: light)" srcset="design/logo/sofadash-logo-horizontal-claro.svg">
  <img src="design/logo/sofadash-logo-horizontal-oscuro.svg" alt="Sofadash" width="360">
</picture>

**Your home and your TV, from the couch.**

A minimalist launcher for Samsung Tizen TVs: your apps, live HDMI inputs and Home Assistant, all from the remote.

**English** · [Español](README.es.md)

[![CI](https://github.com/satoel/sofadash/actions/workflows/ci.yml/badge.svg)](https://github.com/satoel/sofadash/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/satoel/sofadash)](https://github.com/satoel/sofadash/releases/latest)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

![Sofadash home screen](docs/images/en/home.png)

</div>

> [!NOTE]
> Sofadash is in beta. It is built for and tested on one TV, a Samsung TU7100 (2020, Tizen 5.5). It should run on Tizen 5.5 and later, but nobody has tried other models yet. [Tell us how it went](https://github.com/satoel/sofadash/issues).

## Features

| | |
|---|---|
| 📺 **Live HDMI** | See your console, PC or set-top box live on the home screen, and keep it in a small picture while you browse the rest of Sofadash. Choose when you hear it. |
| 🚀 **Your apps** | Pin, sort and hide apps. No ads, no recommendations. |
| 🧩 **TizenBrew** | Its modules, such as TizenTube, show up as regular apps. *Experimental.* |
| 🏠 **Home Assistant** | Lights, air conditioning, cameras, locks and scenes on the home screen. Choose, group and sort what you see. Link it with a QR code and your phone. Optional. |
| 🎨 **Themes** | Eight of them, two with moving backgrounds. Pick the accent color too. |
| 🧱 **Layouts** | Rows or grid. Any theme works with any layout. |
| 💤 **Screensaver** | Time, temperature and Home Assistant notifications, over the theme or a live HDMI input. |
| 🌤️ **Clock and weather** | Animated weather icons, Celsius or Fahrenheit, 12 or 24 hours. |
| 🌍 **Six languages** | English, Spanish, Chinese, Japanese, German and Russian. |
| ⚡ **Fast** | First paint in about one second on a 2020 budget TV. |
| 🔒 **Private** | No accounts, no telemetry. |

| Grid layout | Waves theme |
|---|---|
| ![Grid layout](docs/images/en/grid.png) | ![Waves theme](docs/images/en/waves.png) |
| **Field theme** | **Themes and layouts** |
| ![Field theme](docs/images/en/field.png) | ![Theme picker](docs/images/en/themes.png) |

<sub>Screenshots come from the development simulator, with sample data.</sub>

## Install

You need the TV and a computer on the same network. It takes about ten minutes, and you only set up developer mode once.

### 1. Turn on developer mode on the TV

1. Find your computer's IP address, for example `192.168.0.50`.
2. On the TV, open **Apps** and type **1 2 3 4 5** with the remote. If your remote has no numbers, use its on-screen number pad.
3. Switch **Developer mode** to **On**, and enter your computer's IP as the **Host PC IP**.
4. Hold the power button until the TV restarts. Turning it off and on is not enough.

> [!TIP]
> If you use TizenBrew, its Host PC IP is `127.0.0.1`. Change it to your computer's IP to install Sofadash, and change it back afterwards.

### 2. Install Sofadash

1. Download `sofadash.wgt` from the [latest release](https://github.com/satoel/sofadash/releases/latest).
2. Install [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung) on your computer and open it.
3. Choose your TV, pick **Custom WGT File** and select `sofadash.wgt`. Apps2Samsung signs it for you.
4. Open **Sofadash** on the TV.

To update, repeat this step with the new file. Your settings stay.

### 3. First steps

<img src="docs/images/en/setup.png" alt="First step: choose your language" width="560">

Sofadash walks you through language, city, clock, theme, layout, HDMI inputs and Home Assistant. You can skip it and change everything later in **Settings**.

### 4. Link Home Assistant (optional)

<img src="docs/images/en/link.png" alt="Linking Home Assistant with a QR code" width="560">

1. On the TV, go to **Settings › Home Assistant › Link Home Assistant**.
2. Scan the QR code with a phone on the same Wi-Fi.
3. Enter your Home Assistant address. An IP works best: `192.168.0.10:8123`.
4. Sign in as usual.

No phone at hand, or no QR code? Choose **Link from the TV** and type your username and password with the remote. The password is not saved.

Sign in with a user that is not an administrator: the TV gets that user's permissions.

### 5. Start the TV in Sofadash (optional)

In the TV's settings, turn on **Autorun Last App**. If Sofadash was the last thing you used, the TV will start with it.

## Using it

| To | Do this |
|---|---|
| Open something | **OK** |
| Pin, move or hide an app | Hold **OK** on it |
| Name an input | Hold **OK** on it |
| Turn a light or the air on or off | **OK** on its card |
| Change color, brightness or temperature, or unlock a door | Hold **OK** on its card |
| See a camera full screen | **OK** on its card |
| Choose what to see of your home | **Settings › Home Assistant › What shows at home** |
| Open Settings | **Settings**, at the bottom right of the home screen |
| Go back | **Back** |
| Show diagnostics | **↑ ↑ ↓ ↓ ← → ← →** |
| Go back to the default theme and layout | **↓ ↓ ↑ ↑ → ← → ←** |

The color keys are optional shortcuts. Choose what they do in **Settings › Color keys**.

## Troubleshooting

| Problem | Try this |
|---|---|
| Apps2Samsung cannot find or reach the TV | Check that the Host PC IP is your computer's, and restart the TV by holding the power button. |
| The QR code does not show up | Use **Link from the TV** instead. To help us fix it, take a photo of the gray text under the message and [open an issue](https://github.com/satoel/sofadash/issues): it says which step failed. |
| The TV cannot find Home Assistant | Use its IP instead of a name such as `homeassistant.local`. |
| It feels slow | Set the background to **Still** or **Plain** in **Settings › Look and themes**, or pick a theme without motion. |
| The HDMI picture lags while you play | Choose **Direct HDMI** in **Settings › HDMI inputs**. |

## Roadmap

- [x] Apps, live HDMI, themes, layouts and languages
- [x] Home Assistant on the home screen, your way
- [x] House screen, by rooms
- [x] Notifications over HDMI: doorbell, camera and your automations
- [ ] Community themes, installed from GitHub or a URL

## Privacy

Sofadash has no servers, no accounts and no telemetry. It only talks to:

- **Your Home Assistant**, if you link it. The access token stays on the TV.
- **[Open-Meteo](https://open-meteo.com)**, if you choose a city, with its coordinates rounded to about 1 km.

## Development

You need Node 22 or later.

```bash
git clone https://github.com/satoel/sofadash.git
cd sofadash
npm install
npm run dev        # simulator in the browser: arrows, Enter, Backspace, 1-4 = color keys
npm run wgt        # builds dist/sofadash.wgt
npm test           # unit tests
npx playwright install chromium
npm run e2e        # end-to-end tests
```

Built with TypeScript, Preact and esbuild, for the TV's Chromium 69. Everything that touches Tizen lives in [`app/src/platform`](app/src/platform), so the rest runs in any browser.

Themes are data, never code: see [`themes/`](themes) and the [theme guide](docs/themes.md). The rest of the documentation is in [`docs/`](docs), in Spanish.

## Credits

- [Apps2Samsung](https://github.com/Apps2Samsung/Apps2Samsung), [TizenBrew](https://github.com/reisxd/TizenBrew) and [AeroTizen](https://github.com/helalaou/AeroTizen), for paving the way.
- [Norigin Spatial Navigation](https://github.com/NoriginMedia/Norigin-Spatial-Navigation) and [home-assistant-js-websocket](https://github.com/home-assistant/home-assistant-js-websocket).
- Weather data by [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0). [Inter](https://rsms.me/inter/) typeface (OFL).

## License

[MIT](LICENSE)

<sub>Sofadash is an independent project. It is not affiliated with Samsung, Home Assistant or any other brand mentioned here.</sub>
