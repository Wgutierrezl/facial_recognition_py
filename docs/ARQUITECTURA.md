# Arquitectura — Facil Rekognition

Documento de referencia de la arquitectura del sistema. Cubre el diagrama de contexto, la topología de infraestructura AWS (cuando estaba activa), los flujos de datos principales y el modelo de seguridad.

---

## Diagrama de contexto del sistema

```mermaid
C4Context
    title Sistema de Control de Asistencia — Facil Rekognition

    Person(employee, "Empleado", "Registra entrada/salida con su rostro desde la app móvil")
    Person(admin, "Administrador", "Gestiona empleados, sedes, roles y descarga reportes Excel")

    System(app, "Facil Rekognition", "App móvil + API REST. Controla asistencia por reconocimiento facial biométrico")

    System_Ext(rekognition, "AWS Rekognition", "Servicio de reconocimiento facial. Indexa y compara vectores biométricos")
    System_Ext(rds, "AWS RDS MySQL", "Base de datos relacional en producción")

    Rel(employee, app, "Ficha entrada/salida", "HTTPS + imagen facial")
    Rel(admin, app, "Gestiona sistema y descarga reportes", "HTTPS")
    Rel(app, rekognition, "index_faces / search_faces_by_image", "AWS SDK (boto3) — bytes")
    Rel(app, rds, "Persiste usuarios y asistencias", "PyMySQL + SSL")
```

---

## Topología de infraestructura AWS (período activo)

```mermaid
graph TB
    subgraph Internet
        Mobile["App Expo\n(Expo Go / teléfono)"]
    end

    subgraph AWS["AWS — us-east-1"]
        CF["CloudFront CDN\nd12eeav48qadl8.cloudfront.net"]

        subgraph VPC["VPC"]
            ECS["ECS / Fargate\nTask: backend FastAPI\nPuerto 8000"]
            ECR["ECR\nImagen Docker del backend"]
        end

        subgraph Data["Datos"]
            RDS["RDS MySQL 8\ndb-facial-rekognition...\nPuerto 3306\nSSL requerido"]
        end

        Rekognition["AWS Rekognition\nColección: users_collection\nRegión: us-east-1"]
    end

    Mobile -->|"HTTPS /api/*"| CF
    CF -->|"Reverse proxy"| ECS
    ECS -->|"PyMySQL + SSL (global-bundle.pem)"| RDS
    ECS -->|"boto3 — bytes directos\nsin S3"| Rekognition
    ECR -->|"pull imagen"| ECS
```

> La cuenta AWS fue cerrada. Esta topología documenta el estado que estuvo activo, no el estado actual.

---

## Flujo completo: Registro de empleado

```mermaid
sequenceDiagram
    participant App as App Móvil
    participant API as FastAPI
    participant Rek as AWS Rekognition
    participant DB as Base de datos

    App->>API: POST /api/auth/register\n(multipart: datos + imagen facial)
    API->>Rek: search_faces_by_image(image_bytes, threshold=80)
    alt Rostro ya registrado
        Rek-->>API: FaceMatch encontrado
        API-->>App: HTTP 409 — rostro duplicado
    end
    Rek-->>API: Sin matches
    API->>Rek: create_collection("users_collection") ← idempotente
    Rek-->>API: OK (o ResourceAlreadyExistsException ignorada)
    API->>Rek: index_faces(collection_id, image_bytes, external_image_id)
    Rek-->>API: FaceId (UUID de AWS)
    API->>DB: INSERT users (... face_id=<FaceId AWS> ...)
    DB-->>API: Usuario creado
    API-->>App: HTTP 201 UserResponse
```

---

## Flujo completo: Verificación de asistencia (fichaje de entrada)

```mermaid
sequenceDiagram
    participant App as App Móvil
    participant API as FastAPI
    participant Rek as AWS Rekognition
    participant DB as Base de datos

    App->>API: POST /api/attendance/check-in\n(JWT + multipart: imagen + place_id)
    API->>API: Verificar JWT → extraer user_id del payload
    API->>Rek: search_faces_by_image(image_bytes, threshold=80, max_faces=1)
    alt Sin match
        Rek-->>API: FaceMatches vacío
        API-->>App: HTTP 400 — Face not recognized
    end
    Rek-->>API: FaceId del match
    API->>DB: SELECT users WHERE face_id = <FaceId retornado>
    alt FaceId no coincide con usuario autenticado
        DB-->>API: Usuario diferente
        API-->>App: HTTP 400 — The face does not match the signed-in user
    end
    DB-->>API: Usuario verificado
    API->>DB: INSERT attendance (user_id, place_id, work_date=hoy, entry_time=ahora)
    DB-->>API: Registro creado
    API-->>App: HTTP 201 AttendanceResponse
```

El fichaje de **salida** sigue el mismo flujo de verificación facial, pero en lugar de INSERT hace UPDATE sobre el registro de entrada abierto: actualiza `exit_time` y calcula `total_hours`.

---

## Modelo de seguridad

### Autenticación

| Mecanismo | Implementación | Notas |
|---|---|---|
| Login facial | AWS Rekognition `search_faces_by_image` → FaceId → JWT | Umbral de similitud: 80% |
| Login manual | Email + password → Argon2 verify → JWT | `passlib` con `argon2-cffi` |
| Token | JWT HS256, expiración 60 min | Firmado con `JWT_SECRET_KEY` del entorno |
| Transporte del token | `Authorization: Bearer <token>` | Interceptor axios en el cliente |

### Autorización

FastAPI usa dependencias inyectables para proteger rutas:

```
get_current_user   ← decodifica y valida el JWT en cada request
require_roles()    ← verifica que el campo "role" del payload sea el requerido
```

Ejemplo de ruta protegida:
```python
@router.get("", dependencies=[Depends(require_roles("admin"))])  # GET /api/users
```

### Credenciales AWS

En producción (ECS): las credenciales se proveen vía **IAM Task Role** asignado al task de ECS. `boto3` las resuelve automáticamente desde el metadata endpoint del contenedor — no se necesitan env vars `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY`.

En desarrollo local: usar `~/.aws/credentials` o las variables de entorno.

### Almacenamiento en el cliente

El JWT, el rol y el `user_id` se almacenan con **`expo-secure-store`** (Keychain en iOS, Keystore en Android). No se usa `AsyncStorage` ni `localStorage`.

---

## Backend architecture (hexagonal)

The backend follows ports and adapters. Dependencies point inward only; `tests/unit/test_architecture.py` enforces it.

```mermaid
flowchart LR
    subgraph inbound[Inbound adapters]
        HTTP[FastAPI routers<br/>adapters/inbound/http]
    end
    subgraph core[Core]
        APP[Use cases + ports<br/>application]
        DOM[Entities + rules + errors<br/>domain]
    end
    subgraph outbound[Outbound adapters]
        SQL[SQLAlchemy repositories]
        AWS[AWS Rekognition]
        CV[OpenCV YuNet + SFace<br/>local, free]
        XLS[Excel openpyxl]
        SEC[JWT jose / Argon2]
        CLK[System clock]
    end
    CFG[config: Settings + Container<br/>composition root]
    HTTP --> APP --> DOM
    SQL -.implements.-> APP
    AWS -.implements.-> APP
    CV -.implements.-> APP
    XLS -.implements.-> APP
    SEC -.implements.-> APP
    CLK -.implements.-> APP
    CFG --> HTTP
    CFG --> SQL
    CFG --> AWS
    CFG --> CV
```

| Layer | Package | May import |
|---|---|---|
| Domain | `app/domain` | Standard library only |
| Application | `app/application` | Domain |
| Adapters | `app/adapters/inbound/http`, `app/adapters/outbound/*` | Application, domain, their own framework |
| Composition root | `app/config` (`settings.py`, `container.py`) and the entry points `app/main.py`, `app/bootstrap_admin.py`, `app/set_user_role.py` | Everything |

Key decisions:

- **Face recognition is a port** (`FaceRecognizer`: `ensure_ready`, `reset`, `index_face`, `search_face`). `FACE_PROVIDER` picks the adapter. Collection id, region and match threshold live in adapter settings, never in use cases. The Rekognition client is created lazily, once per process.
- **Two face providers, no lock-in.** `FACE_PROVIDER=rekognition` uses AWS Rekognition. `FACE_PROVIDER=opencv` runs locally and for free: OpenCV YuNet detects the face, SFace turns the largest face into a 128-float embedding, and the embedding is stored in the `face_embeddings` table (`face_id` UUID, `external_id`, `embedding` float32 bytes, `created_at`). A search returns the best cosine match at or above `OPENCV_COSINE_THRESHOLD` (default `0.363`, the SFace recommendation). Registration may add up to 2 extra photos of the same person: their embeddings must match the main photo and are stored concatenated in the same row, so one face id can be matched by any of its photos. The Rekognition adapter rejects extra photos until it uses Rekognition user vectors. Models are loaded on first use, so the API starts without them; `scripts/download_opencv_models.sh` fetches them from the official opencv_zoo. Face ids are provider-specific: switching providers means re-registering faces.
- **Clock is a port**, so check-in/out rules are tested with a fixed time.
- **Errors map by type.** Each domain error's base class decides its HTTP status (`BusinessRuleViolationError` 400, `AuthenticationError` 401, `NotFoundError` 404, `ConflictError` 409, `NoFaceDetectedError` 422, `FaceRecognitionUnavailableError` 503). One exception handler in `adapters/inbound/http/errors.py` does the mapping and also generates the documented error examples in Swagger, so routers have no `try/except`. Anything unexpected is a plain `500 Internal Server Error`.
- **Resource-oriented REST API (v2).** `/api/auth/*` for sign-up and login, `/api/users`, `/api/attendance` (with query filters, shared by the list and the Excel report), `/api/roles`, `/api/areas`, `/api/places`. Destructive operations on the face gallery are server commands (`python -m app.reset_face_gallery`), not endpoints.
- **Tables are created at startup** (FastAPI lifespan), not at import time.

Known bugs not fixed yet (see `tests/api/test_known_bugs.py`, marked `xfail`):

1. Registration indexes the face before saving the user. If the insert fails (for example a duplicate `name`), the face stays in the gallery and blocks that face from registering again.
2. Shifts crossing midnight cannot be closed (`check-out` only looks at today's record) and `worked_hours` would be negative.

Fixed:

- The `/api/roles`, `/api/areas` and `/api/places` create endpoints require the `admin` role (401 without a token, 403 for other roles).
- Not-found and invalid-credential errors used to surface as HTTP 500 (or 400). They now return 404 and 401 with plain English messages, and empty lists return `200 []`.
- Registration used to trust the `role_id` sent by the client, so anyone could register as an admin. Public registration now always grants the `employee` role and ignores `role_id`. The first admin is created with `python -m app.bootstrap_admin` (see `backend/README.md`); after that, an admin promotes users with `PATCH /api/users/{user_id}/role`. The API never changes an admin's role, so admins cannot remove each other; `python -m app.set_user_role` demotes an admin from the server and never removes the last one. A role change applies from the user's next login, because the role travels in the JWT: a demoted admin keeps admin access until their current token expires.

---

## Limitaciones de la arquitectura

### Sin sistema de migraciones (Alembic)

El esquema se crea con `Base.metadata.create_all(bind=engine)` al arrancar el servidor. Esto funciona correctamente para la creación inicial pero **no aplica cambios** en tablas existentes. Cualquier modificación de modelo en producción requiere:

1. Modificar la tabla manualmente en RDS, o
2. Recrear la base de datos (pérdida de datos).

La solución correcta es Alembic con migraciones versionadas.

### Geofencing no aplicado

El modelo `Place` almacena `latitude`, `longitude` y `radius_meters` con la intención de validar que el empleado esté físicamente en la sede al fichar. Esta validación **nunca se implementó** en `AttendanceService`. Los datos existen en la tabla pero no tienen efecto en el flujo de negocio.

### ~~`RekognitionService` sin singleton~~ (resolved)

Resolved by the hexagonal refactor: `RekognitionFaceRecognizer` is built once by the composition root and creates its boto3 client lazily on first use.

### Sin CI/CD ni IaC

Los deploys a ECS fueron manuales (build de imagen → push a ECR → actualización del task). No existe ningún archivo de pipeline (`.github/workflows/`, `buildspec.yml`) ni de infraestructura como código (Terraform, CDK). La infraestructura AWS no es reproducible a partir del repositorio.

### Frontend sin deploy resuelto

El Dockerfile de Expo en `facial_prod` no produce un artefacto distribuible para dispositivos móviles. Expo en producción requiere **EAS Build** (genera `.apk` / `.ipa`) y opcionalmente **EAS Update** para actualizaciones OTA. El frontend se usó exclusivamente vía Expo Go durante el demo.

### CORS (now configurable)

CORS origins come from `CORS_ORIGINS` (comma-separated). When it is empty, development allows `"*"` and any other environment allows no cross-origin requests. Production should set the CloudFront domain:

```bash
CORS_ORIGINS=https://d12eeav48qadl8.cloudfront.net
```
