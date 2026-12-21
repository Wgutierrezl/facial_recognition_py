# REST API redesign

Objective: resource-oriented URLs, fewer endpoints, a clean error contract and a descriptive Swagger, with the mobile app updated in the same change.
Branch: `feat/rest-api-redesign` (stacked on `fix/admin-only-routes`, PR #3). Delivery: feature-branch-chain (tracker `feat/rest-api-redesign`, draft, no merge). Test runner: `cd backend && .venv/bin/pytest -q` and `.venv/bin/ruff check .`; frontend: `npx tsc --noEmit` (needs `npm install`).

## Specs

- **S1 Clean, REST URLs.** User: "mejorar la url de esos endpoints, hacerle una refactorizacion tambie, ya que creo que hay endpoits innecesarios, o que hacen basicamente lo mismo pero con mas pasos". Approved map (option A, "vamos con la A, vamos a dejar este proyecto, lo mas limpio posible"):
  ```
  GET    /health
  POST   /api/auth/register              (was users/registerUser)
  POST   /api/auth/login                 (was users/loginManually)
  POST   /api/auth/login/face            (was users/searchUserByFace)
  GET    /api/users                      (admin; was users/getAllUsers)
  GET    /api/users/me                   (was users/getProfile)
  GET    /api/users/{user_id}            (admin; was users/getUserById)
  PATCH  /api/users/{user_id}/role       (admin; was PUT users/updateUserRole/{user_id})
  GET    /api/roles    POST /api/roles   (POST admin)
  GET    /api/areas    POST /api/areas   (POST admin)
  GET    /api/places   POST /api/places  (POST admin)
  POST   /api/attendance/check-in        (was attendance/registerEntrance)
  POST   /api/attendance/check-out       (was attendance/registerExit)
  GET    /api/attendance/me              (was attendance/getMyAttendance)
  GET    /api/attendance/me/current      (was attendance/getActualAttendance)
  GET    /api/attendance?user_id=&place_id=&area_id=&from=&to=   (admin; replaces getAllAttendance and getAttendanceByUserId)
  GET    /api/attendance/report?<same filters>   (admin, .xlsx; replaces POST createReportAttendance)
  ```
- **S2 Remove redundant endpoints.** `createCollection` (registration already prepares the face gallery), `deleteCollection` (moved to a server command, see S4), `getRoleById`, `getAreaById`, `getPlaceById` (unused), `getAttendanceByUserId` (a filter of the attendance list), `createReportAttendance` (becomes GET with the list filters). The old URLs stop existing (no deprecated aliases: option A).
- **S3 Clean error contract** (recommended and accepted with option A: "como esto rompe todas las URLs de todos modos, es el momento natural para corregir los códigos de error heredados"). Body stays `{"detail": "<message>"}`. Assumption: standard HTTP semantics and plain English messages:
  - 400 business rule violations (entrance already registered, no open attendance, enrollment photo rules, admin role rules).
  - 401 invalid credentials on login, face not recognized on face login, missing/invalid token.
  - 403 role not allowed.
  - 404 user, role, area or place not found; no open attendance for `me/current`.
  - 409 email already registered, face already registered, duplicate catalog name.
  - 422 request validation and "No face detected in the image".
  - Empty lists return 200 `[]`, never an error. 500 only for unexpected failures, without leaking internals.
  - The strict xfails in `tests/api/test_known_bugs.py` for not-found mapping flip to passing tests.
- **S4 Face gallery reset from the server.** Replaces `deleteCollection`: `python -m app.reset_face_gallery` with an explicit confirmation flag, same style as `app.bootstrap_admin` and `app.set_user_role`.
- **S5 Descriptive Swagger.** User: "tenemos que mejorar la documentacion que hicimos en swagger, que sea mas descriptiva, con mas ejemplos". Every operation: summary, description (what it does, who can call it), request and response examples, documented error responses with their exact messages; tags with descriptions; API title, version and description.
- **S6 Mobile app updated in the same change** (option A: "Romper ahora y actualizar las llamadas de la app en el mismo cambio"). All calls in `frontend/face-recognition-app/functions/*.ts` use the new URLs, methods and query parameters, and their error handling matches S3. The app has no tests: Walter checks it on the phone.
- **S7 Docs.** `backend/README.md` and `docs/ARQUITECTURA.md` describe the new contract; no reference to removed endpoints remains.

## Tasks

| ID | Specs | Route | Status | Evidence |
|---|---|---|---|---|
| T1 | S1, S2 | inline | done: 20 operations, OpenAPI dump and local server checked | c77abba (PR 1) |
| T2 | S3 | inline | done: global handler by error base class; known-bug xfail for not-found removed | c77abba (PR 1) |
| T3 | S4 | inline | done: `python -m app.reset_face_gallery --yes`; RED (module missing) then GREEN | 49c567a (PR 2) |
| T4 | S5 | inline | done: summaries, descriptions, field examples, 401/403 plus per-error examples generated from domain errors | c77abba (PR 1) |
| T5 | S6 | delegated (parallel unit, disjoint surface `frontend/`) + parent fix-ups (`rol`->`role`, `role_id` removed) | done; tsc not run (no node_modules) | 3dc0c12 (PR 3) |
| T6 | S7 | inline | done | c77abba (PR 1) + 49c567a (reset section, PR 2) |

## Log

- L1 (2026-12-21, user, verbatim): "ok, ya quedo, ahora si, que nos queda faltando, lo que si veo, es que tenemos que mejorar la documentacion que hicimos en swagger, que sea mas descriptiva, con mas ejemplos, incluos mejorar la url de esos endpoints, hacerle una refactorizacion tambie, ya que creo que hay endpoits innecesarios, o que hacen basicamente lo mismo pero con mas pasos, revisa esos endpoints a ver"
- L2 (2026-12-21, user, verbatim): "vamos con la A, vamos a dejar este proyecto, lo mas limpio posible" (A = break now and update the app calls in the same change).
- L3: Review found 26 operations; the app calls 20 of them, all from `functions/{area,attendance,place,role,users}_functions.ts`. Frontend `node_modules` is not installed, so TypeScript cannot be checked until `npm install` runs.
- L4 (2026-12-21): Decisions while implementing, inside S3 "lo mas limpio posible": success codes 201 for register, check-in and catalog creation; session field `rol` renamed to `role`; ignored `role_id` form field removed (app no longer sends it); misconfigured face provider returns 503 "Face recognition is not available" with the reason only in the server log and CLI output; login by unknown face is 401 "Face not recognized", check-in with unknown face is 400. Real server with Walter's local .env: /docs 200, login 200, users/me 200, attendance [] 200, report 404, me/current 404, bad password 401.
- L5: Diff is ~2100 changed lines (backend ~1450, frontend ~210, docs ~70): over the 400-line slice budget, delivery strategy question pending before the first commit.
- L6 (2026-12-21, user, verbatim): "en pr encadenados por favor" / "de feature branch chain".
- L7: Independent verifier (item 2, guards rewired): no blockers, S1-S7 pass. Fixed advisories: OpenAPI no longer documents 404 area/place on register nor 422 on face login/check-in (never raised); `GET /api/users/{user_id}` description; app comment on empty filters; ARQUITECTURA no longer names the removed rekognition routes. Open advisories (pre-existing, out of scope): register with a missing area_id returns 500 and leaves a row that breaks `GET /api/users`; AWS search on a photo without a face returns 500; empty report 404 body is not readable by the app (arraybuffer).
- L8: Slices: PR 1 `feat/rest-api-redesign-1-api` c77abba (982+/789-, size:exception: errors and routes share the same router files, about half is tests), PR 2 `-2-reset` 49c567a (160+/11-), PR 3 `-3-app` 3dc0c12 (101+/109-). Each slice: ruff clean; suite 261 passed (PR 1) and 265 passed (PR 2, PR 3 has no backend change). Push and PRs pending Walter's OK; PR #3 must merge before the tracker.
