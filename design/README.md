# Diseño

Lo de esta carpeta es una exportación del 9 de diciembre de 2026.

- `screens/`: capturas 1920×1080 de cada pantalla. Son la referencia visual del tema Sofadash.
- `html/`: el HTML estático de cada pantalla, con sus estilos. Sirve para copiar medidas, colores y estructura. **No es código para reutilizar tal cual**: usa `gap` en flexbox y otras cosas que no andan en Chromium M69, y no tiene navegación con el control.
- `tokens.json`: los tokens del tema Sofadash, en el formato de `docs/themes.md`.
- `logo/`: el logo y sus reglas, en `logo/README.md`.

## Pantallas

| Archivo | Pantalla | Notas |
|---|---|---|
| `01-inicio` | Inicio | Reloj y clima; Casa (4 tarjetas); escenas; "Entradas y apps" con la **tarjeta HDMI en vivo** (416×234) primero y enfocada |
| `02-casa` | Casa | Ambientes a la izquierda, entidades del ambiente a la derecha |
| `03-ambiente-y-timbre` | Modo ambiente y aviso de timbre | El aviso aparece abajo a la derecha, igual que sobre el HDMI |
| `04-vincular` | Vincular Home Assistant | QR + código de 4 dígitos |
| `05-sistema-visual` | Sistema visual | Colores, tipografía y estados de foco |
| `06-ajustes-hdmi` | Ajustes › Entradas HDMI | Modo al abrir (overlay o directo), vista previa, sonido al enfocar, nombres |
| `07-ajustes-temas` | Ajustes › Apariencia y temas | Temas instalados, instalar tema, acento, densidad, fondo |
| `08-ajustes-avisos` | Ajustes › Avisos | Tamaño, posición (grilla de 3 × 3 sin el centro), transparencia del fondo, duración y vista previa sobre la entrada |
| `09-ajustes-home-assistant` | Ajustes › Home Assistant | Interruptor general, funciones que se prenden y apagan, qué se muestra (ambientes, entidades, escenas, fuentes de avisos, clima) |

## Reglas visuales

- Fondo casi negro (`#0B0C0E`), superficies en dos niveles. Un solo acento cálido (`#F5B95B`) para "encendido" y el acento de cada tema.
- Foco: escala ×1,06, borde blanco de 2 px y sombra. Presionado: ×0,98 por 80 ms.
- **Excepción, la tarjeta HDMI en vivo:** el video es un rectángulo de hardware, así que esa tarjeta no escala con el foco. Usa el borde y la sombra.
- Texto mínimo de 20 px. Zona segura de 96 px a los lados y 54 px arriba y abajo.
- Solo se animan `transform` y `opacity`. Nada de blur detrás de paneles (`backdrop-filter` no existe en M69): se usan superficies opacas o semitransparentes planas.
