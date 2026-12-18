# Tema de ejemplo: Cine

Un tema de la comunidad para Sofadash, para copiar y cambiar. Es solo datos: JSON, CSS y SVG.
Cómo funciona cada archivo: [docs/themes.md](../../docs/themes.md).

Trae un layout propio, `layouts/cartelera.json` (API de temas 1.1, Sofadash 0.7.0 o más nueva): una cartelera con reloj, clima y dos filas. Aparece en Ajustes como `ejemplo.cine/cartelera`.

## Probarlo

1. Copiá esta carpeta a un repositorio tuyo, con `theme.json` en la raíz o en una carpeta.
2. Revisalo con el mismo validador que la tele, desde una copia del repo de Sofadash:
   `npm run validate-theme -- ./ruta/al/tema`.
3. Creá un tag de versión (por ejemplo `1.0.0`) y subilo.
4. En la tele: Ajustes › Apariencia y temas › Instalar tema, y escribí `usuario/repo@1.0.0`
   (con `/carpeta` al final si el tema no está en la raíz), o mandalo desde el celular con el QR.
