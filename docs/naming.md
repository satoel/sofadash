# Nombre del proyecto

**Nombre:** Sofadash. Decidido el 9 de diciembre de 2026.

## Cómo se escribe

- Siempre en una sola palabra: **Sofadash**. Nunca "Sofa Dash", "SofaDash" ni "Sofa" a secas: ya hay launchers para PC que se llaman "Sofa", y "sofa dashboard" es el nombre de un repo de SOFAStack (microservicios).
- En código, repo, archivos y claves: `sofadash`.
- ID de Tizen: paquete `SofadashTV`, app `SofadashTV.Sofadash`.
- Evento de avisos de Home Assistant: `sofadash_notify`.
- Lema sugerido para el README: "Tu casa y tu tele, desde el sillón."

## Verificaciones hechas

| Qué | Resultado |
|---|---|
| GitHub | Ningún repo con el nombre exacto "sofadash" |
| Apps y launchers (web) | Ninguna app ni launcher con ese nombre |
| Idiomas | Sin malas palabras ni dobles sentidos en español, portugués, inglés, italiano, francés, alemán, ruso, polaco, turco y japonés. En el inglés de Nigeria y Ghana "dash" también significa propina o regalo; pegado a "sofa" no se lee así |
| "Dashsofa" (alternativa) | Descartada: "Dash Sofa" es el nombre de varios sillones que se venden |

## Pendiente antes de la 1.0

- Buscar "Sofadash" en [USPTO](https://tmsearch.uspto.gov/) y [EUIPO](https://euipo.europa.eu/eSearch/), clases 9 y 42.
- Reservar el repo `satoel/sofadash` y, si se quiere, un dominio.
- No usar "Home Assistant" ni "HA" en el nombre ni en el logo. En la descripción se puede decir "con integración para Home Assistant". No usar el sello "Works with Home Assistant" sin la certificación de la Open Home Foundation.

## Para que renombrar siga siendo barato

- El nombre visible sale de un solo lugar: `app/src/brand.ts` (`APP_NAME`, `APP_SLUG`).
- El ID de Tizen está solo en `tizen/config.xml`.
- Las claves de `localStorage` y el nombre del evento de avisos usan `APP_SLUG`.
- El ID de paquete de Tizen no se cambia después de la primera instalación: la tele trataría la app como otra y se perdería la configuración guardada.
