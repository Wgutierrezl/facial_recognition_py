# Backend — Facil Rekognition

REST API for attendance control with face recognition. FastAPI, hexagonal architecture (ports and adapters). See `../docs/ARQUITECTURA.md` for the dependency-rule diagram and design decisions.

---

## Layout

```
app/
├── domain/                 # Entities (dataclasses), business rules, domain errors. No frameworks.
├── application/
│   ├── ports.py            # Repository, FaceRecognizer, PasswordHasher, TokenService, ReportExporter, Clock
│   ├── dto.py              # Commands, filters, read models
│   └── use_cases/          # catalog, users, attendance, face_collection
├── adapters/
│   ├── inbound/http/       # FastAPI routers, schemas, auth/role dependencies, legacy error envelopes
│   └── outbound/
│       ├── sqlalchemy/     # ORM models (legacy schema), mappers, repositories
│       ├── aws/            # AWS Rekognition FaceRecognizer
│       ├── opencv/         # Local OpenCV YuNet + SFace FaceRecognizer (free, no cloud)
│       ├── excel/          # openpyxl attendance report
│       ├── security/       # JWT (python-jose), Argon2 (passlib)
│       └── system/         # System clock
├── config/
│   ├── settings.py         # Environment configuration (pydantic-settings)
│   └── container.py        # Composition root: wires adapters into use cases
├── main.py                 # ASGI entry point (uvicorn app.main:app)
├── bootstrap_admin.py      # CLI: create the first admin
└── set_user_role.py        # CLI: change a user's role, including demoting an admin
```

Dependency rule: `domain` ← `application` ← `adapters` ← `config`. Only `config` and `main.py` know concrete adapters. `tests/unit/test_architecture.py` fails if an inner layer imports an outer one.

---

## Endpoints

All endpoints use the `/api` prefix, except `/health`. Swagger UI: `http://localhost:8000/docs`.

| Method | Path | Auth | Body | Response |
|---|---|---|---|---|
| `POST` | `/api/users/registerUser` | No | multipart: `name`, `email`, `password`, `area_id`, `place_id`, `file` (`role_id` is accepted but ignored: new users are always `employee`), optional `extra_files` (up to 2, `opencv` provider only) | `UserResponse` |
| `POST` | `/api/users/searchUserByFace` | No | multipart: `image` | `SessionData` |
| `POST` | `/api/users/loginManually` | No | JSON: `{ email, password }` | `SessionData` |
| `GET` | `/api/users/getAllUsers` | JWT · admin | — | `UserResponse[]` |
| `GET` | `/api/users/getProfile` | JWT | — | `UserResponse` |
| `GET` | `/api/users/getUserById/{user_id}` | JWT · admin | — | `UserResponse` |
| `PUT` | `/api/users/updateUserRole/{user_id}` | JWT · admin | JSON: `{ role_id }` | `UserResponse`. 404 `User not found` / `Role not found`; 400 `An admin's role can only be changed with the server command line` (admins cannot demote each other; see *Changing an admin's role*). The new role applies from the user's next login (the role travels in the JWT). |
| `POST` | `/api/attendance/registerEntrance` | JWT | multipart: `place_id`, `image` | `AttendanceResponse` |
| `POST` | `/api/attendance/registerExit` | JWT | multipart: `image` | `AttendanceResponse` |
| `GET` | `/api/attendance/getMyAttendance` | JWT | — | `AttendanceResponse[]` |
| `GET` | `/api/attendance/getAttendanceByUserId/{user_id}` | JWT · admin | — | `AttendanceResponse[]` |
| `GET` | `/api/attendance/getAllAttendance` | JWT · admin | — | `AttendanceResponse[]` |
| `GET` | `/api/attendance/getActualAttendance` | JWT | — | `AttendanceResponse` |
| `POST` | `/api/attendance/createReportAttendance` | JWT · admin | JSON: `{ user_id?, place_id?, area_id?, start_date?, end_date? }` | `.xlsx` file |
| `POST` | `/api/areas/createArea` | JWT · admin | JSON: `{ name }` | `AreaResponse` |
| `GET` | `/api/areas/getAreaById/{area_id}` | No | — | `AreaResponse` |
| `GET` | `/api/areas/getAllAreas` | No | — | `AreaResponse[]` |
| `POST` | `/api/places/createPlace` | JWT · admin | JSON: `{ name, latitude, longitude, radius_meters }` | `PlaceResponse` |
| `GET` | `/api/places/getPlaceById/{place_id}` | No | — | `PlaceResponse` |
| `GET` | `/api/places/getAllPlaces` | No | — | `PlaceResponse[]` |
| `POST` | `/api/roles/createRole` | JWT · admin | JSON: `{ name }` | `RoleResponse` |
| `GET` | `/api/roles/getRoleById/{role_id}` | No | — | `RoleResponse` |
| `GET` | `/api/roles/getAllRoles` | No | — | `RoleResponse[]` |
| `POST` | `/api/rekognition/createCollection` | JWT · admin | — | `{ message, status }` |
| `DELETE` | `/api/rekognition/deleteCollection` | JWT · admin | — | `{ message, status }` |
| `GET` | `/health` | No | — | `{ "status": "ok" }` |

`SessionData` is `{ user_id, name, rol, token }`. Error envelopes are legacy and intentionally preserved (several "not found" cases return 500); `tests/api` documents every one of them.

---

## Environment variables

| Variable | Required | Default | Description |
|---|---|---|---|
| `JWT_SECRET_KEY` | **Yes** | — | HS256 signing key. The app does not start without it. |
| `JWT_EXPIRE_MINUTES` | No | `60` | Token lifetime. |
| `ENVIRONMENT` | No | `development` | `development` uses SQLite; anything else uses MySQL. |
| `DATABASE_URL` | No | — | Full SQLAlchemy URL. Overrides every other DB setting. |
| `SQLITE_PATH` | No | `backend/recognition.db` | SQLite file in development. |
| `DATABASE_HOST` | In production | — | MySQL host (no longer hardcoded). |
| `DATABASE_PORT` | No | `3306` | MySQL port. |
| `DATABASE_USER` | No | `admin` | MySQL user. |
| `DATABASE_PASSWORD` | In production | — | MySQL password (URL-escaped automatically). |
| `DATABASE_NAME` | No | `rekognition` | MySQL database. |
| `DATABASE_SSL_CA` | No | `certs/global-bundle.pem` | CA bundle for MySQL TLS. Startup fails if the file is missing; set it to an empty value to connect without a custom CA. |
| `FACE_PROVIDER` | No | `rekognition` | `rekognition` (AWS) or `opencv` (local, free). See [Face providers](#face-providers). |
| `REKOGNITION_COLLECTION_ID` | For face features | — | Rekognition collection. Without it the API starts but face endpoints fail. |
| `REKOGNITION_FACE_MATCH_THRESHOLD` | No | `80` | Minimum similarity for a match. |
| `REKOGNITION_REGION` / `AWS_REGION` / `AWS_DEFAULT_REGION` | No | boto3 default chain | First one set wins. |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Outside AWS | — | Not needed with an IAM role. |
| `OPENCV_DETECTOR_MODEL_PATH` | No | `backend/models/face_detection_yunet_2023mar.onnx` | YuNet face detector model (`FACE_PROVIDER=opencv`). |
| `OPENCV_RECOGNIZER_MODEL_PATH` | No | `backend/models/face_recognition_sface_2021dec.onnx` | SFace face embedding model (`FACE_PROVIDER=opencv`). |
| `OPENCV_COSINE_THRESHOLD` | No | `0.363` | Minimum cosine similarity for a match (SFace recommended value). Higher is stricter. |
| `CORS_ORIGINS` | No | `*` in development, none elsewhere | Comma-separated list of allowed origins. |

`backend/.env` is loaded automatically (also exported to the process so boto3 sees AWS credentials).

---

## Face providers

`FACE_PROVIDER` picks the `FaceRecognizer` adapter. Use cases are the same for both.

| Provider | Where faces live | Cost | Needs |
|---|---|---|---|
| `rekognition` (default) | AWS Rekognition collection `REKOGNITION_COLLECTION_ID` | Paid per image | AWS credentials |
| `opencv` | `face_embeddings` table in the app database | Free (Apache 2.0 models), CPU only | Two ONNX model files |

The `opencv` adapter detects faces with OpenCV YuNet, keeps the largest face, computes a 128-float SFace embedding and stores it (float32 bytes) with a new UUID face id. A search returns the stored face with the highest cosine similarity when it is at or above `OPENCV_COSINE_THRESHOLD`.

Multi-photo enrollment: `registerUser` accepts up to 2 `extra_files` besides `file` (3 photos in total). With `opencv`, every extra photo must match the main one (otherwise `400 The extra photos must show the same person as the main photo`), all embeddings are stored concatenated in the face id's single row, and a search matches the best photo of each face. In a test on real webcam photos, 3 enrollment photos raised the hit rate from about 97% to about 99.7% with no false positives. With `rekognition`, extra photos are rejected with `400 Extra photos are not supported by the configured face provider` (it would need Rekognition user vectors). More than 2 extras returns `400 You can upload at most 2 extra photos`. Rows written with several photos cannot be read by versions before this feature, so do not roll back across it with multi-photo users in the table. An image that cannot be decoded counts as "no face". `deleteCollection` empties the table; `createCollection` loads and checks the models.

Download the models once (they are not committed; the script writes a `.gitignore` inside `backend/models/`):

```bash
cd backend
./scripts/download_opencv_models.sh            # into backend/models/
FACE_PROVIDER=opencv uvicorn app.main:app --reload
```

If a model file is missing, face endpoints fail with a message naming the missing path. In Docker, mount the folder: `-v "$PWD/models:/app/models"` (the default paths resolve to `/app/models/...`).

Faces indexed by one provider are not visible to the other: switching providers means registering faces again (`users.face_id` stores the provider's id).

---

## Run locally

Requires Python 3.11+ and the `venv` module (on Debian/Ubuntu: `sudo apt install python3-venv`). Use `python3`: Ubuntu has no `python` command, and without an active virtual environment `pip` refuses to install (`externally-managed-environment`).

```bash
cd backend
python3 -m venv .venv               # once
source .venv/bin/activate           # every new terminal; the prompt shows (.venv)
pip install -r requirements-dev.txt # once, and when requirements change
cp .env.example .env                # once: set JWT_SECRET_KEY at least
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

For local development without AWS, set `FACE_PROVIDER=opencv` in `.env` and download the models with `scripts/download_opencv_models.sh`. `requirements.txt` holds what the API needs (the Docker image uses it); `requirements-dev.txt` adds pytest and ruff.

With Docker Compose: `docker compose up --build`. Tables are created on startup. The SQLite file lives in `backend/data/recognition.db` (mounted at `/app/data`).

### First admin

Creating roles, areas and places and managing the face collection require an admin token, so a fresh installation needs one admin created from the command line. It uses the same `.env` as the API, creates the `admin` and `employee` roles, an area and a place when they do not exist yet (matched by name), and registers the admin with a face photo:

```bash
cd backend
python -m app.bootstrap_admin --name "Jane Admin" --email jane@example.com \
    --photo jane.jpg --latitude 6.25 --longitude -75.56
```

The password comes from `BOOTSTRAP_ADMIN_PASSWORD` or is prompted for; it is never an argument, so it stays out of the shell history. Optional: `--area` (default `Administration`), `--place` (default `Main office`) and `--radius-meters` (default `100`). With Docker Compose, copy the photo into `backend/data/` (mounted at `/app/data`) and run `docker compose run --rm backend python -m app.bootstrap_admin --photo /app/data/jane.jpg ...`. Run `python -m app.bootstrap_admin --help` for every option.

### Changing an admin's role

Through the API an admin can promote users (`PUT /api/users/updateUserRole/{user_id}`) but never change another admin's role, so admins cannot remove each other. Demote an admin from the server instead; it refuses to remove the last admin:

```bash
cd backend
python -m app.set_user_role --email jane@example.com --role employee
```

The change applies from the user's next login: a demoted admin keeps admin access until their current token expires (`JWT_EXPIRE_MINUTES`). Email and role name must match exactly (case-sensitive). With Docker Compose: `docker compose run --rm backend python -m app.set_user_role ...`; run `--help` for the options.

---

## Tests

```bash
cd backend
pip install -r requirements-dev.txt
ruff check .
pytest -q --cov=app --cov-report=term-missing
```

| Suite | Path | What it covers |
|---|---|---|
| Unit | `tests/unit` | Domain rules, every use case with in-memory fakes (`tests/fakes.py`: repositories, `FakeFaceRecognizer`, `FixedClock`, hasher, tokens, exporter), outbound adapters with stubs (Rekognition client stub, JWT, Argon2, Excel), settings, dependency rule. |
| Integration | `tests/integration` | SQLAlchemy repositories on in-memory SQLite, including report filters and legacy schema names. |
| API | `tests/api` | HTTP contract through `TestClient`: routes, fields, response shapes, status codes and error messages, characterized against the pre-refactor code (`main` @ `e8581f5`). Known legacy bugs are `xfail` tests in `test_known_bugs.py`. |

No test calls AWS or the network. API tests build the app with `create_api(Container(settings, engine=<in-memory>, face_recognizer=FakeFaceRecognizer()))`.

---

## Database schema

```
roles
  id         INT PK AUTO_INCREMENT
  name       VARCHAR(100) UNIQUE NOT NULL

areas
  id         INT PK AUTO_INCREMENT
  name       VARCHAR(500) UNIQUE NOT NULL

places
  id             INT PK AUTO_INCREMENT
  name           VARCHAR(100) UNIQUE NOT NULL
  latitude       VARCHAR(100) NOT NULL
  longitude      VARCHAR(100) NOT NULL
  radius_meters  INT DEFAULT 50        ← geofencing (not enforced)

users
  user_id       VARCHAR(100) PK        ← UUID v4
  name          VARCHAR(100) UNIQUE NOT NULL
  email         VARCHAR(100) UNIQUE NOT NULL
  password_hash VARCHAR(100) NULLABLE  ← nullable: face-only users
  role_id       INT FK → roles.id
  area_id       INT FK → areas.id
  place_id      INT FK → places.id
  face_id       VARCHAR(100) UNIQUE NOT NULL  ← face id returned by the FaceRecognizer

attendance
  id            INT PK AUTO_INCREMENT
  user_id       VARCHAR(100) FK → users.user_id NOT NULL
  place_id      INT FK → places.id NOT NULL
  work_date     DATE NOT NULL
  entry_time    TIME NOT NULL
  exit_time     TIME NULLABLE
  total_hours   FLOAT NULLABLE
  face_verified VARCHAR(100) DEFAULT 'yes'
```

> `face_verified` stores the face id returned by the recognizer at check-in (not a boolean).

---

---

## Known limitations

- **No Alembic**: tables are created with `create_all()` at startup; schema changes need manual migration.
- **Geofencing not applied**: `Place.latitude/longitude/radius_meters` are stored but never checked.
- **Legacy error envelopes and bugs** are kept on purpose; see `../docs/ARQUITECTURA.md`.
