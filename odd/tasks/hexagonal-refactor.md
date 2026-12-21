# Hexagonal refactor of facil_rekognition backend
Objective: refactor the FastAPI backend to hexagonal architecture with tests and a GitHub Actions CI pipeline, keeping every existing endpoint's behavior. Branch: `refactor/hexagonal-backend`. Delivery: ask-on-risk. Test runner: pytest (backend).

## Specs
- S1. "refactoricemos ese proyecto, con buenas practicas, usando arquitectura hexagonal en el backend": domain (entities + rules, no FastAPI/SQLAlchemy/boto3 imports), application (use cases + ports), adapters (inbound FastAPI routers; outbound SQLAlchemy repositories, AWS Rekognition, Excel, JWT, Argon2, clock). Dependency direction only inward.
- S2. Preserve the public HTTP contract: same routes, methods, request fields, response shapes and status codes as `main` at e8581f5 (users, attendance, area, place, role, rekognition). Any intentional change must be listed in the Log.
- S3. "implementado sus respectivos tests": unit tests for domain and use cases with in-memory fakes for every port; integration tests for SQLAlchemy repositories on SQLite; API tests with FastAPI TestClient and a fake face recognizer. No test calls AWS.
- S4. Configuration from environment (pydantic-settings or equivalent): DB URL/ENVIRONMENT, JWT secret, Rekognition region and collection id, CORS origins. No hardcoded RDS host, region or collection id. Provide `backend/.env.example`.
- S5. Face recognition behind a port (`FaceRecognizer`) with TWO adapters: AWS Rekognition and a free local one (OpenCV YuNet detection + SFace embeddings, Apache 2.0), "para que no dependamos de uno solo". Adapter chosen by env var (e.g. `FACE_PROVIDER=rekognition|opencv`). The local adapter stores face embeddings itself (DB table, cosine similarity, configurable threshold) and returns a stable face id, so use cases stay provider-agnostic. Tests use a fake; the OpenCV adapter gets its own tests with small fixture images or a stubbed model, no network.
- S6. "implementando un pipeline de ci/cd en Github actions": `.github/workflows/backend-ci.yml` running lint (ruff) and pytest with coverage on push/PR touching `backend/`; Docker build check. CD (deploy to AWS) is out of scope until Walter decides target and credentials (assumption).
- S7. Docs: update `docs/ARCHITECTURE.md` (or `docs/ARQUITECTURA.md`) and `backend/README.md` with the new layout, how to run tests, env vars.

## Tasks
- T1 · S1-S5, S7 · delegated writer (context backstop) · backend hexagonal refactor + tests · done 33d0cb0 (143 passed, 2 xfailed, ruff clean; `backend/.env.example` blocked by auto-mode deny rule, Walter creates it) · independent verifier PASS (73 differential HTTP scenarios identical to baseline, OpenAPI identical; advisories: compose bind-mount of recognition.db, SSL CA skipped if missing)
- T1b · S5 (OpenCV adapter) · delegated writer · done ee2fd7e + docs (24 new tests with stubbed cv2; real-model run not done: model download needs Walter approval)
- T1c · verifier advisories · inline · done c39b6cc (MySQL CA fail-fast, compose ./data volume; RED observed)
- T2 · S6 · inline · GitHub Actions CI · done 6f2fdb3 (YAML parsed; docker build not run locally, runs in CI)
- T3 · frontend refactor + redesign (feature folders, TanStack Query, typed API client, env URL, Jest + RNTL, new UI) · after backend refactor

## Log
- L1 (2026-12-21, Walter verbatim): "Si, primero quiero que refactoricemos ese proyecto, con buenas practicas, usando arquitectura hexagonal en el backend, implementado sus respectivos tests, y si es posible, implementando un pipeline de ci/cd en Github actions por fa, y te iba a preguntar, que otra herramienta, a parte de aws rekognition nos sirve para hacer el escaneo facial y eso, y si es gratis mejor, y dime, como se puede refactorizar el lado del frontend"
- L2: Baseline `main` e8581f5. Layered backend (~1.2k lines services+controllers), no tests, hardcoded RDS host/region/collection, CORS "*", no Alembic, geofence fields unused (out of scope).
- L3: Route T1 to one delegated writer because the parent session is past the long-context backstop; no parallel units.
- L4 (2026-12-21, Walter verbatim): "Ok, vamos entonces con eso que ya comenzaste, en su rama de refacfor, y si, ya que vamos a hacer arquitectura hexagonal, lo tendremos tanto con el de aws de rekognition, como el de esos de herramientas que me ofreces gratis, par que no dependamos de uno solo, y una vez refactoricemos, ahi si, optaremos por un rediseño" → S5 rewritten (two adapters), T1b added, T3 now includes redesign after the refactor. Free provider chosen: OpenCV YuNet + SFace (Apache 2.0, CPU, commercial use OK).
- L5 (2026-12-21): Verifier PASS on 33d0cb0. T1b added OpenCV adapter (Risk item 1: new face_embeddings table via create_all; item 5: opencv-python-headless, numpy). Advisories fixed in c39b6cc. Suite: 171 passed, 2 xfailed, ruff clean. Pending: `backend/.env.example` (Walter copies it), model download approval, push/PR (Walter's decision), T3 frontend.
