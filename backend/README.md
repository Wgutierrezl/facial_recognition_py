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
│   └── use_cases/          # catalog, users, attendance, bootstrap, face_gallery
├── adapters/
│   ├── inbound/http/       # FastAPI routers, schemas, auth/role dependencies, error mapping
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
├── seed_demo.py            # CLI: demo data for development
├── reset_face_gallery.py   # CLI: delete every registered face
└── set_user_role.py        # CLI: change a user's role, including demoting an admin
```

Dependency rule: `domain` ← `application` ← `adapters` ← `config`. Only `config` and `main.py` know concrete adapters. `tests/unit/test_architecture.py` fails if an inner layer imports an outer one.

---

## Endpoints

All endpoints use the `/api` prefix, except `/health`. Swagger UI: `http://localhost:8000/docs`.

Swagger documents every operation with examples and its error responses, so it is the reference; this table is the overview.

| Method | Path | Auth | Body or query | Success |
|---|---|---|---|---|
| `POST` | `/api/auth/register` | No | multipart: `name`, `email`, `password`, `area_id`, `place_id`, `file`, optional `extra_files` (up to 2, `opencv` provider only). New users are always `employee`. `file` is also kept as the user's photo (see [Photo storage](#photo-storage)). | `201` `UserResponse` |
| `POST` | `/api/auth/login` | No | JSON: `{ email, password }` | `200` `SessionResponse` |
| `POST` | `/api/auth/login/face` | No | multipart: `image` | `200` `SessionResponse` |
| `GET` | `/api/users` | JWT · admin | — | `200` `UserResponse[]` |
| `GET` | `/api/users/me` | JWT | — | `200` `UserResponse` |
| `GET` | `/api/users/{user_id}` | JWT · admin | — | `200` `UserResponse` |
| `GET` | `/api/users/{user_id}/photo` | JWT · admin | — | `200` raw image bytes, `Content-Type` as uploaded (an `image/*` type, else `image/jpeg`). `404 User photo not found` when the user has none. |
| `PATCH` | `/api/users/{user_id}/role` | JWT · admin | JSON: `{ role_id }` | `200` `UserResponse`. Admins cannot change another admin's role (see *Changing an admin's role*); the new role applies from the user's next login. |
| `POST` | `/api/attendance/check-in` | JWT | multipart: `place_id`, `image` | `201` `AttendanceResponse` |
| `POST` | `/api/attendance/check-out` | JWT | multipart: `image` | `200` `AttendanceResponse` |
| `GET` | `/api/attendance/me` | JWT | — | `200` `AttendanceResponse[]` |
| `GET` | `/api/attendance/me/current` | JWT | — | `200` `AttendanceResponse` (today's, open or closed) |
| `GET` | `/api/attendance` | JWT · admin | query: `user_id`, `place_id`, `area_id`, `from`, `to` (all optional, dates `YYYY-MM-DD`) | `200` `AttendanceResponse[]` |
| `GET` | `/api/attendance/report` | JWT · admin | same query as above | `200` `.xlsx` file |
| `GET` / `POST` | `/api/roles` | GET no · POST JWT · admin | JSON: `{ name }` | `200` `RoleResponse[]` / `201` `RoleResponse` |
| `GET` / `POST` | `/api/areas` | GET no · POST JWT · admin | JSON: `{ name }` | `200` `AreaResponse[]` / `201` `AreaResponse` |
| `GET` / `POST` | `/api/places` | GET no · POST JWT · admin | JSON: `{ name, latitude, longitude, radius_meters }` | `200` `PlaceResponse[]` / `201` `PlaceResponse` |
| `GET` | `/api/settings` | JWT | — | `200` `{ "time_format": "24h" }` (organization-wide; `24h` until an admin changes it) |
| `PUT` | `/api/settings` | JWT · admin | JSON: `{ time_format }`, `"12h"` or `"24h"` | `200` the saved settings, same shape as `GET`. Any other value: `422`. Stored in the `app_settings` table (created on startup). |
| `GET` | `/health` | No | — | `200` `{ "status": "ok" }` |

`SessionResponse` is `{ user_id, name, role, token }`. Send the token as `Authorization: Bearer <token>`.

### Errors

Every error body is `{ "detail": "<message>" }`. Lists never fail when empty: they return `200 []`.

| Status | When | Example `detail` |
|---|---|---|
| `400` | A business rule is broken | `You already checked in today at 08:01:12` |
| `401` | No token, bad token, wrong password, or unknown face at login | `Not authenticated`, `Invalid email or password`, `Face not recognized` |
| `403` | The token's role is not allowed | `You don't have permission to perform this action` |
| `404` | The user, role, area, place or record does not exist | `User not found`, `User photo not found`, `You have not checked in today` |
| `409` | It already exists | `A user with this email already exists`, `An item named 'Sales' already exists` |
| `422` | Invalid input, or no face in the photo | `No face detected in the image` |
| `503` | The face provider is not configured (the reason goes to the server log) | `Face recognition is not available` |

The status of each domain error comes from its base class in `app/domain/errors.py`; `app/adapters/inbound/http/errors.py` maps them, so routers never catch domain errors.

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
| `PHOTO_STORAGE` | No | `local` | Where registration photos live: `local` (a directory) or `s3` (an S3-compatible bucket). See [Photo storage](#photo-storage). |
| `PHOTO_STORAGE_DIR` | No | `backend/data/photos` | Photo directory with `PHOTO_STORAGE=local`. |
| `S3_BUCKET` | With `PHOTO_STORAGE=s3` | — | Bucket name. The app does not start without it when `PHOTO_STORAGE=s3`. |
| `S3_ENDPOINT_URL` | No | AWS S3 | Endpoint of an S3-compatible provider (Cloudflare R2, Supabase Storage, Backblaze B2, MinIO). Empty for AWS S3. |
| `S3_REGION` | No | boto3 default chain | Bucket region (`auto` for R2). |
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

Multi-photo enrollment: `POST /api/auth/register` accepts up to 2 `extra_files` besides `file` (3 photos in total). With `opencv`, every extra photo must match the main one (otherwise `400 The extra photos must show the same person as the main photo`), all embeddings are stored concatenated in the face id's single row, and a search matches the best photo of each face. In a test on real webcam photos, 3 enrollment photos raised the hit rate from about 97% to about 99.7% with no false positives. With `rekognition`, extra photos are rejected with `400 Extra photos are not supported by the configured face provider` (it would need Rekognition user vectors). More than 2 extras returns `400 You can upload at most 2 extra photos`. Rows written with several photos cannot be read by versions before this feature, so do not roll back across it with multi-photo users in the table. An image that cannot be decoded counts as "no face".

Download the models once (they are not committed; the script writes a `.gitignore` inside `backend/models/`):

```bash
cd backend
./scripts/download_opencv_models.sh            # into backend/models/
FACE_PROVIDER=opencv uvicorn app.main:app --reload
```

If a model file is missing, face endpoints fail with a message naming the missing path. In Docker, mount the folder: `-v "$PWD/models:/app/models"` (the default paths resolve to `/app/models/...`).

Faces indexed by one provider are not visible to the other: switching providers means registering faces again (`users.face_id` stores the provider's id).

---

## Photo storage

`POST /api/auth/register` keeps the main photo (`file`, not `extra_files`) through the `PhotoStorage` port; admins read it with `GET /api/users/{user_id}/photo`. Photos never go to the database. `PHOTO_STORAGE` picks the adapter:

| Value | Where photos live | Needs |
|---|---|---|
| `local` (default) | `PHOTO_STORAGE_DIR`: one file per user id plus a `<user_id>.content-type` sidecar | Nothing (`backend/data/` is git-ignored) |
| `s3` | Object `user-photos/<user_id>` in `S3_BUCKET`, with its `ContentType` | `S3_BUCKET`; credentials from boto3's chain (`AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, profile or IAM role) |

For an S3-compatible provider set `S3_ENDPOINT_URL` (and `S3_REGION` when the provider needs one) and put that provider's access keys in `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`. Keep the bucket private: the API serves photos to admins only. Users registered before this feature have no photo (`404`).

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

### Demo data

To try the app without registering everyone by hand, fill a development database with demo data:

```bash
cd backend
SEED_DEMO_PASSWORD=... python -m app.seed_demo
```

It adds 3 places, 4 areas, 8 employees (emails ending in `@demo.local`, all with that password) and their attendance for the last 2 working weeks, plus open shifts today. Running it again adds nothing. Demo employees have no face in the gallery and no photo: they log in with the password, and the admin sees their initials. It only runs with `ENVIRONMENT=development`.

### Changing an admin's role

Through the API an admin can promote users (`PATCH /api/users/{user_id}/role`) but never change another admin's role, so admins cannot remove each other. Demote an admin from the server instead; it refuses to remove the last admin:

```bash
cd backend
python -m app.set_user_role --email jane@example.com --role employee
```

The change applies from the user's next login: a demoted admin keeps admin access until their current token expires (`JWT_EXPIRE_MINUTES`). Email and role name must match exactly (case-sensitive). With Docker Compose: `docker compose run --rm backend python -m app.set_user_role ...`; run `--help` for the options.


### Resetting the face gallery

There is no endpoint to delete faces. To empty the gallery (the Rekognition collection, or the `face_embeddings` table with `opencv`), run on the server:

```bash
cd backend
python -m app.reset_face_gallery --yes
```

User accounts stay, but nobody can log in or check in by face until they enroll again. Without `--yes` it changes nothing. Registration creates the gallery when needed, so there is no "create" command.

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
| API | `tests/api` | HTTP contract through `TestClient`: routes, fields, response shapes, status codes and error messages, plus the server commands. Known bugs not fixed yet are `xfail` tests in `test_known_bugs.py`. |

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
