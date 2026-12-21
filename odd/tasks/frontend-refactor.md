# Frontend refactor

Objective: clean the Expo app (`frontend/face-recognition-app`) without changing behavior.
Branch: `refactor/frontend-cleanup` (worktree `../facil_rekognition-frontend-refactor`, so Metro on main keeps serving Walter's phone). Delivery: ask-on-risk.
Checks: no test runner in the app; every task gates on `npx tsc --noEmit` (green) and `npx expo lint` (0 errors; baseline 20 warnings).

## Specs

- S1: "ve revisando el frontend, y si puedes, ve metiéndole un refacfor, porque también esta sucio"
- S2 (assumption): behavior-preserving. Bugs found during the audit are fixed only in separate, signed-off tasks.

## Tasks

- [x] T1 (S1, inline): remove Expo template leftovers (explore, modal, parallax, collapsible, external-link, hello-wave, haptic-tab, themed-*, icon-symbol*, use-theme-color, constants/theme, reset-project script) and unused imports in layouts.
- [ ] T2 (S1, inline): strip dead code: debug `console.*`, unused imports/exports, the unreachable facial-login branch in `app/(tabs)/index.tsx`, commented-out code, dead style keys.
- [ ] T3 (S1, inline): shared theme tokens (colors) and common style blocks.
- [ ] T4 (S1, inline): shared UI components and `utils/date.ts` / `utils/attendance.ts`.
- [ ] T5 (S1, inline): unified API layer (error helper, image FormData helper, typed models).
- [ ] T6 (S1, inline): split AdminDashboard, RegisterScreen, FacialVerification.
- [ ] T7 (pending decision): expo-router routes instead of `useState` screen switching.
- [ ] T8 (pending decision): remove unused npm deps (`lucide-react`, `sweetalert2`, `tailwindcss`, `buffer`); needs `npm install` to refresh the lockfile.
- [ ] T9 (pending decision): audit bugs: EmployeeDashboard interval never cleared; RegisterScreen reports success without awaiting; addPlace/addArea not awaited and lists never refresh; facial login does not save `userId`; history shows the user's home place instead of the attendance place; FacialVerification shows "registrada correctamente" before the server confirms.

## Log

- L1 (2026-12-21): "Oye, mientras, ve revisando el frontend, y si puedes, ve metiéndole un refacfor, porque también esta sucio"
- L2: read-only audit done. Baseline: tsc green, lint 0 errors / 20 warnings.
