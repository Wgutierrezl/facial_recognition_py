# App visual redesign (style A) and face auto-scan

Objective: restyle the mobile app with the chosen style A and analyze a face auto-scan flow. Branch `feat/app-visual-redesign` from main 8a8140e. Delivery: single PR (Walter prefers no chains). Tests: `npx jest`, `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform android`.

## Specs

- S1. Visual redesign with style A. Quote: "la morada me gusto, que es la opcion A". Reference mockups: https://claude.ai/artifact/JAi6j9shYacnbGX5LMcFZM (section A): light ground #F5F6FB, indigo header #4F46E5 with rounded bottom, white cards with soft shadow, status chips. Quote: "mirate como podemos meterle estilo a esa app, tanto para el admin como para el empleado".
- S2. Keep the admin Excel report. Quote: "tambien estaba integrada la opcion de que el admin puede descargar un reporte en excel sobre este mismo, espero que no lo hayas borrado". The download button must stay in the redesigned admin screen.
- S3. Face scan without a capture button (analysis first). Quote: "en vez de que sea tomar la foto, un boton de tomar foto, que sea como esos sistemas, que nos va reconociendo la cara mediante un estado de carga, que sea solo escanear la cara, y si es conocida, nos deje entrar, tal y como se hace en cualquier otro escaner facial, para que analicemos, como implementar ese tambien por fa".
- S4 (assumption). Behavior, API calls, accessibility labels and existing tests stay as they are; only the look changes in T1-T3.

## Tasks

- [x] T1 S1,S4 - design tokens, shared UI (header, card, button, badge) - inline - tsc 0 errors, lint clean, jest 88/88
- [ ] T2 S1,S4 - employee screens (dashboard, history, site selection) - delegated (parallel with T3)
- [ ] T3 S1,S2,S4 - admin screen, keeping the Excel export - delegated (parallel with T2)
- [ ] T4 S1,S4 - login and register - inline
- [ ] T5 S3 - face auto-scan: waiting on Walter's choice of approach

## Log

- L1 (2026-12-21) "arranca con el rediseño, y mas cuanto se trata de entrar con la cara , que es la camara o lo que es la preview ara capturar la foto, en vez de que sea tomar la foto, un boton de tomar foto, que sea como esos sistemas, que nos va reconociendo la cara mediante un estado de carga, que sea solo escanear la cara, y si es conocida, nos deje entrar, tal y como se hace en cualquier otro escaner facial, para que analicemos, como implementar ese tambien por fa"
- L2 Evidence: POST /api/auth/login/face returns 401 for both "no face" and "unknown face" (search_face returns None for both). FacialVerification modal is shared by login and check-in/out.
- L3 Route: T2 and T3 run in parallel writers (disjoint screens, several files each); T1 and T4 inline.
