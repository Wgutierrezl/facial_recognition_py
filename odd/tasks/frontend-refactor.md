# Frontend refactor

Objective: clean the Expo app (`frontend/face-recognition-app`) without changing behavior.
Branch: `refactor/frontend-cleanup` (worktree `../facil_rekognition-frontend-refactor`, so Metro on main keeps serving Walter's phone). Delivery: ask-on-risk.
Checks: `npm test` (Jest, added in T10), `npm run typecheck`, `npm run lint` (0 errors).

## Specs

- S1: "ve revisando el frontend, y si puedes, ve metiéndole un refacfor, porque también esta sucio"
- S2 (assumption): behavior-preserving. Bugs found during the audit are fixed only in separate, signed-off tasks.
- S4: add tests to the app on this branch. Walter: "Hay que agregarle los distintos test a este mismo entonces"
- S5: complete refactor including T3, T4, T6, T7 (expo-router routes) and T8 (unused deps). Walter: "Hagamos ese refacfor completo, como te dije, la idea es dejar el app lo más limpia posible"
- S3: fix the six audit bugs on this branch, one commit each. Walter: "Claro, hay que arreglarlos"

## Tasks

- [x] T1 (S1, inline): remove Expo template leftovers (explore, modal, parallax, collapsible, external-link, hello-wave, haptic-tab, themed-*, icon-symbol*, use-theme-color, constants/theme, reset-project script) and unused imports in layouts.
- [x] T2 (S1, inline): strip dead code: debug `console.*`, unused imports/exports, the unreachable facial-login branch in `app/(tabs)/index.tsx`, commented-out code, dead style keys.
- [x] T3 (S1 S5, delegated: context backstop): shared theme tokens (colors) and common style blocks. Commit: see L12.
- [x] T4 (S1 S5, delegated: context backstop): shared UI components and `utils/date.ts` / `utils/attendance.ts`. Commit: see L13.
- [ ] T5 (S1, inline): unified API layer (error helper, image FormData helper, typed models).
- [x] T6 (S1 S5, delegated: context backstop): split AdminDashboard, RegisterScreen, FacialVerification. Commit: see L14.
- [ ] T7 (S5, delegated: context backstop): expo-router routes instead of `useState` screen switching.
- [x] T8 (S5, delegated: context backstop): remove unused npm deps (`lucide-react`, `sweetalert2`, `tailwindcss`, `buffer`); needs `npm install` to refresh the lockfile. Commit: see L11.
- [x] T9 (S3, inline): audit bugs, one commit each (5d18253, e090a2d, 02ce80d, f18e831, 354083c, HEAD): EmployeeDashboard interval never cleared; RegisterScreen reports success without awaiting; addPlace/addArea not awaited and lists never refresh; facial login does not save `userId`; history shows the user's home place instead of the attendance place; FacialVerification shows "registrada correctamente" before the server confirms.
- [x] T10 (S4, inline): Jest suite (jest-expo, Testing Library) for the API layer, contexts and screens, with one regression test per T9 bug; frontend CI workflow.

## Log

- L1 (2026-12-21): "Oye, mientras, ve revisando el frontend, y si puedes, ve metiéndole un refacfor, porque también esta sucio"
- L2: read-only audit done. Baseline: tsc green, lint 0 errors / 20 warnings.
- L3: T1 done in ca8f90a-amended (template files, `typecheck` script added).
- L4: T2 done together with most of T5, because the dead code lived in the API layer: `toApiError`, `imagePart` and `MULTIPART` helpers in `api_function.ts`; `role_functions.ts`, `GetAttendanceByUserId`, `getUserId`, `skipAuth` and unused context members removed; models typed (`ImageFile`, `work_date: string`, `total_hours: number`). Each function keeps its swallow-or-throw contract. Copy change: every "no response" error now reads "No se pudo conectar con el servidor. Verifica tu conexión.". tsc green, lint 0 errors / 2 warnings (both exhaustive-deps; the EmployeeDashboard one is the T9 interval bug).
- L5 (2026-12-21): "Claro, hay que arreglarlos" (fix the 6 audit bugs here, one commit each).
- L6: T9 done. Interval cleared in its own effect, with `refreshMyAttendances` made stable via useCallback. Register awaits the result and disables the button while it sends. New `refreshCatalog` in AuthContext runs after a place or area is created. Both logins share `startSession`, which saves the userId. History shows `item.place`. FacialVerification copy now says "¡Rostro capturado!" / "Enviando para verificación..." and the error says "No se pudo capturar el rostro". tsc green, lint clean. Not yet checked on a device.
- L7 (2026-12-21): "Hay que agregarle los distintos test a este mismo entonces"
- L8: T10 done. Dev deps: jest ~29.7, jest-expo ~54.0.18, @testing-library/react-native ^13.3.3, react-test-renderer 19.1.0 (pinned to react 19.1.0; latest needs react ^19.3). The worktree now has its own node_modules. 53 tests in 11 suites, about 4 s. RED proof: each T9 regression test fails on the code before its fix (clock, register, catalog refresh, face-login userId, history place, capture copy). Added `accessibilityLabel` "Agregar sede"/"Agregar área" to the "+" buttons so the tests and screen readers can find them. New `.github/workflows/frontend-ci.yml`: typecheck, lint, test on Node 20. Lint has 1 warning left (AdminDashboard exhaustive-deps, baseline; T6 resolves it).
- L9 (2026-12-21): "Hagamos ese refacfor completo, como te dije, la idea es dejar el app lo más limpia posible"
- L10: route: the parent context is past the backstop, so a bounded writer takes T8, T3, T4, T6 (one commit each), then a second writer takes T7, which depends on the new structure.
- L11: T8 done. Removed `lucide-react`, `sweetalert2`, `tailwindcss`, `buffer`, `expo-image`, `expo-haptics`, `expo-symbols`, `@react-navigation/bottom-tabs` (grep: no imports, not in app.json plugins; expo-router ships its own bottom-tabs) and `tailwind.config.js`. expo stays 54.0.31. tsc clean, lint 0 errors / 1 warning, jest 53/53.
- L12: T3 done. `constants/theme.ts` (color tokens) and `styles/common.ts` (shadows, card, panel, header, errorBox, backButton, formLabel, input, stat, iconCircle); every hex literal in components and styles now uses a token; inline styles moved to named keys; 61 dead style keys deleted (45 admin, 10 login, 6 facial; grep shows no use). Evidence: a scratch Jest dump of every flattened style before/after shows identical values for all kept keys; the only difference is Login `errorText` gaining `fontSize: 14`, the React Native default. tsc clean, lint 0 errors / 1 warning, jest 53/53.
- L13: T4 done. `components/ui/`: AppHeader, BackButton, Dropdown (replaces the 5 hand-written pickers), ErrorBox, StatCard (stacked/inline), HoursBadge (pill/tag). Admin and history rows differ in layout, so only their hours badge is shared, not a whole AttendanceRow. `utils/date.ts` and `utils/attendance.ts` hold the duplicated date, filter, hour-sum and stats logic; 13 new tests in `__tests__/utils/` pass in America/Bogota, UTC and Asia/Tokyo. Render diff against the T3 commit (scratch Jest dump of every screen and open dropdown, flattened styles) is identical except admin dropdown texts now set `fontSize: 14` explicitly (the default) and `{x}h` renders as one string. Existing quirk kept: `new Date('YYYY-MM-DD')` is UTC midnight, so week/month stats can shift a day west of UTC. tsc clean, lint 0 errors / 1 warning, jest 66/66.
- L14: T6 done. AdminDashboard (604 lines) is now a 90-line composition of `hooks/useAdminAttendance.ts` and `components/admin/` (StatsGrid, CatalogCard used for both places and areas, FiltersCard, AttendanceList). RegisterScreen uses `hooks/useRegisterForm.ts` and `components/register/FacialCaptureField.tsx` (`facialCaptured` folded into `facialFile !== null`). FacialVerification uses `hooks/useFaceCapture.ts` and `components/facial/CaptureResult.tsx`. The exhaustive-deps warning is fixed: `getAllAttendances` and `getUsers` are `useCallback` in their contexts and listed as effect deps; new stability tests fail on the old contexts (2 RED) and pass now, and a hook test proves one load across re-renders. Render diff against the T4 commit is identical except the attendance list wrapper no longer carries an empty style. tsc clean, lint 0 errors / 0 warnings, jest 71/71.
