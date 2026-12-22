# App visual redesign (style A) and face auto-scan

Objective: restyle the mobile app with the chosen style A and analyze a face auto-scan flow. Branch `feat/app-visual-redesign` from main 8a8140e. Delivery: single PR (Walter prefers no chains). Tests: `npx jest`, `npx tsc --noEmit`, `npx expo lint`, `npx expo export --platform android`.

## Specs

- S1. Visual redesign with style A. Quote: "la morada me gusto, que es la opcion A". Reference mockups: https://claude.ai/artifact/JAi6j9shYacnbGX5LMcFZM (section A): light ground #F5F6FB, indigo header #4F46E5 with rounded bottom, white cards with soft shadow, status chips. Quote: "mirate como podemos meterle estilo a esa app, tanto para el admin como para el empleado".
- S2. Keep the admin Excel report. Quote: "tambien estaba integrada la opcion de que el admin puede descargar un reporte en excel sobre este mismo, espero que no lo hayas borrado". The download button must stay in the redesigned admin screen.
- S3. Face scan without a capture button (analysis first). Quote: "en vez de que sea tomar la foto, un boton de tomar foto, que sea como esos sistemas, que nos va reconociendo la cara mediante un estado de carga, que sea solo escanear la cara, y si es conocida, nos deje entrar, tal y como se hace en cualquier otro escaner facial, para que analicemos, como implementar ese tambien por fa".
- S5. Walter chose option 1 for now: "hagamos mientras, la que me dices de las fotos simultaneas y eso". Login by face scans automatically: a silent photo about every 1.5 s, sent to POST /api/auth/login/face, enter on the first match, stop after about 15 s with a retry. Assumption: login only; register (enrollment photo) and check-in/out keep the manual capture; backend contract unchanged (no 422 for no face yet).
- S4 (assumption). Behavior, API calls, accessibility labels and existing tests stay as they are; only the look changes in T1-T3.

## Tasks

- [x] T1 S1,S4 - design tokens, shared UI (header, card, button, badge) - inline - tsc 0 errors, lint clean, jest 88/88
- [x] T2 S1,S4 - employee screens (dashboard, history, site selection) - delegated (parallel with T3) - cdb2891
- [x] T3 S1,S2,S4 - admin screen, keeping the Excel export - delegated (parallel with T2) - 6102d23
- [x] T4 S1,S4 - login and register - inline - f3a40cf (tsc 0, lint clean, jest 90/90)
- [x] T5 S3,S5 - face auto-scan for face login (option 1, polling in Expo Go) - inline - 1521000 (RED: hook suite failed without the module; GREEN: tsc 0, lint clean, jest 20 suites 99/99, android export OK)

## Log

- L1 (2026-12-21) "arranca con el rediseño, y mas cuanto se trata de entrar con la cara , que es la camara o lo que es la preview ara capturar la foto, en vez de que sea tomar la foto, un boton de tomar foto, que sea como esos sistemas, que nos va reconociendo la cara mediante un estado de carga, que sea solo escanear la cara, y si es conocida, nos deje entrar, tal y como se hace en cualquier otro escaner facial, para que analicemos, como implementar ese tambien por fa"
- L2 Evidence: POST /api/auth/login/face returns 401 for both "no face" and "unknown face" (search_face returns None for both). FacialVerification modal is shared by login and check-in/out.
- L3 Route: T2 and T3 run in parallel writers (disjoint screens, several files each); T1 and T4 inline.
- L4 Seam check after T2+T3: tsc 0 errors, lint clean, jest 18 suites 90/90, expo export android OK. Removed unused styles/{Admin,EmployeeDashboard,EmployeeHistory,SiteSelection}Styles.ts. Dropped copy: dashboard button subtexts; admin list "En progreso" (no test asserted them).
- L5 T5: proposed option 1 (polling scan in Expo Go, 422 for no face) vs option 2 (on-device detection, needs development build). Walter asked which to pick when leaving Expo Go; answered: Expo development build, compiled locally. Awaiting his choice.
- L6 (2026-12-21) "jmm,  no lo se rick, dejame pienso, hagamos mientras, la que me dices de las fotos simultaneas y eso". Dev build decision (EAS vs local) deferred by Walter. Machine has no Android SDK/JDK and 19 GB free.
