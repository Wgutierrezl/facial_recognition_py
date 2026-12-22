# Frontend — Facil Rekognition

App móvil de control de asistencia por reconocimiento facial. Permite a los empleados fichar entrada/salida con su cámara y a los administradores gestionar el sistema.

Construida con React Native vía Expo SDK 54 y expo-router para el enrutamiento basado en archivos.

---

## Stack

| Tecnología | Versión | Rol |
|---|---|---|
| React Native | 0.81.5 | Framework base |
| Expo SDK | ~54.0.31 | Plataforma de build y runtime |
| expo-router | ~6.0.21 | Enrutamiento basado en archivos |
| expo-camera | ~17.0.10 | Captura de imagen facial (`CameraView`, `takePictureAsync`) |
| expo-secure-store | — | Almacenamiento seguro del JWT, rol y userId |
| axios | — | Cliente HTTP con interceptor de JWT (Bearer automático) |
| TypeScript | — | Lenguaje principal |
| lucide-react-native | — | Iconografía |

---

## Mapa de pantallas

La navegación usa rutas de archivo de expo-router (`app/`). Cada ruta es un contenedor delgado: lee la sesión de `AuthContext`, monta el componente de pantalla de `components/` y navega con `router.push` / `router.replace` / `router.dismissTo`. El botón "atrás" de Android recorre el stack de forma nativa.

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | LoginScreen | Pública (pantalla inicial) |
| `/register` | RegisterScreen | Pública, desde el login |
| `/employee` | EmployeeDashboard | Sesión con rol `employee` |
| `/employee/history` | EmployeeHistory | Sesión con rol `employee` |
| `/employee/site` | SiteSelection | Sesión con rol `employee` |
| `/employee/verify?action=entrada\|salida&placeId=<id>` | FacialVerification | Sesión con rol `employee` |
| `/admin` | AdminDashboard | Sesión con cualquier otro rol |

```
/ (LoginScreen)
    ├── [login manual o facial] → éxito → replace según rol:
    │       ├── employee → /employee
    │       └── admin    → /admin
    └── [Regístrate aquí] → /register → éxito o "Volver al login" → /

/employee (EmployeeDashboard)
    ├── [marcar entrada] → /employee/site → /employee/verify?action=entrada&placeId=<id>
    │                          └── rostro confirmado → markEntry → /employee
    ├── [marcar salida]  → /employee/verify?action=salida
    │                          └── rostro confirmado → markExit → /employee
    ├── [ver historial]  → /employee/history → /employee
    └── [cerrar sesión]  → replace a /

/admin (AdminDashboard)
    └── Vista de asistencia global + gestión; [cerrar sesión] → replace a /
```

Reglas de acceso (`components/navigation/ProtectedStack.tsx`):

- Sin sesión (`currentUser` nulo), `/employee/*` y `/admin` redirigen a `/`.
- Con sesión, cada usuario solo ve su panel: el rol `employee` va a `/employee` y cualquier otro rol a `/admin` (`utils/routes.ts`).
- El login hace `replace` al panel, así "atrás" no vuelve al login; el logout hace `replace` a `/`.
- Cancelar la selección de sede o la verificación facial vuelve a `/employee`. Si falta `placeId` al marcar entrada se muestra "No se seleccionó una sede".

---

## Estructura de archivos

```
frontend/face-recognition-app/
├── app/                         ← Rutas de expo-router
│   ├── _layout.tsx              ← Root layout: AuthProvider, AdminProvider, AttendanceProvider y Stack
│   ├── index.tsx                ← / (login)
│   ├── register.tsx             ← /register
│   ├── employee/
│   │   ├── _layout.tsx          ← Stack protegido (rol employee)
│   │   ├── index.tsx            ← /employee (panel)
│   │   ├── history.tsx          ← /employee/history
│   │   ├── site.tsx             ← /employee/site
│   │   └── verify.tsx           ← /employee/verify (entrada o salida)
│   └── admin/
│       ├── _layout.tsx          ← Stack protegido (rol admin)
│       └── index.tsx            ← /admin (panel)
├── components/
│   ├── LoginScreen.tsx
│   ├── RegisterScreen.tsx
│   ├── FacialVerification.tsx   ← CameraView + takePictureAsync → API call
│   ├── AdminDashboard.tsx
│   ├── EmployeeDashboard.tsx
│   ├── EmployeeHistory.tsx
│   ├── SiteSelection.tsx
│   ├── navigation/              ← ProtectedStack: redirecciones por sesión y rol
│   ├── ui/                      ← Piezas compartidas: AppHeader, BackButton, Dropdown, ErrorBox, HoursBadge, StatCard
│   ├── admin/                   ← Partes del panel de admin: StatsGrid, CatalogCard, FiltersCard, AttendanceList
│   ├── register/                ← FacialCaptureField del formulario de registro
│   ├── facial/                  ← Paneles de resultado de la captura facial
│   └── context/
│       ├── AuthContext.tsx       ← Estado global de usuario autenticado
│       ├── AttendanceContext.tsx ← Estado de asistencia activa
│       └── AdminContext.tsx      ← Datos de administración
├── functions/
│   ├── api_function.ts          ← Instancia axios con baseURL e interceptor JWT
│   ├── users_functions.ts
│   ├── attendance_functions.ts
│   ├── area_functions.ts
│   ├── place_functions.ts
│   ├── storage.ts               ← Wrapper de expo-secure-store
│   └── models/                  ← Interfaces TypeScript (user, attendance, area, place, role)
├── constants/
│   └── theme.ts                 ← Tokens de color compartidos
├── styles/                      ← StyleSheet por pantalla
│   └── common.ts                ← Bloques compartidos (sombras, tarjetas, header, errores)
├── utils/
│   ├── date.ts                  ← formatDate, weekStart
│   ├── attendance.ts            ← Filtros, suma de horas y estadísticas de asistencia
│   └── routes.ts                ← Panel de inicio según el rol
├── __tests__/                   ← Jest: app (rutas), functions, context, components, hooks, utils
└── hooks/
    ├── use-color-scheme.ts      ← Tema claro/oscuro del stack (root layout)
    ├── useAdminAttendance.ts    ← Carga, filtros, estadísticas y exportación del panel de admin
    ├── useRegisterForm.ts       ← Estado, validación y envío del registro
    └── useFaceCapture.ts        ← Estado de la cámara y captura manual
```

---

## Variable de entorno

| Variable | Requerida | Descripción |
|---|---|---|
| `URL` | No | URL base del backend **incluyendo** el prefijo `/api`. Si no se define, la app usa una IP de LAN hardcodeada en `functions/api_function.ts`. |

Crear el archivo `.env` en la raíz del proyecto (`frontend/face-recognition-app/.env`):

```env
URL=http://<IP-de-tu-máquina>:8000/api
```

> Expo expone las variables con prefijo `EXPO_PUBLIC_` en SDK 50+. Verificar la compatibilidad con la versión SDK 54 si se usa esa convención. En la versión actual del código se lee directamente `process.env.URL`.

---

## Desarrollo local con Expo Go

```bash
cd frontend/face-recognition-app

# 1. Instalar dependencias
npm install

# 2. Crear archivo de entorno apuntando a tu backend local
echo "URL=http://192.168.1.XX:8000/api" > .env
# Reemplazar XX con la IP real de la máquina que corre el backend
# El teléfono y la máquina deben estar en la misma red Wi-Fi

# 3. Iniciar Metro bundler
npx expo start
```

Escanear el QR con la app **Expo Go** (iOS / Android).

## Tests y verificación

```bash
npm test            # Jest (jest-expo + Testing Library)
npm run typecheck   # tsc --noEmit
npm run lint        # expo lint
```

Los tests viven en `__tests__/`:

| Carpeta | Qué cubren |
|---|---|
| `functions/` | Capa API con axios simulado: parámetros, multipart, mensajes de error y qué respuestas se tragan (401/404) |
| `context/` | Login (contraseña y rostro), catálogo, estado de asistencia del día, marcar entrada/salida, funciones estables |
| `components/` | Pantallas con contextos simulados: registro, panel de empleado, historial, panel de admin, captura facial |
| `utils/` | Fechas, filtros de asistencia y cálculo de horas |
| `hooks/` | Panel de admin: carga única, filtros, estadísticas y exportación |

La cámara no corre en Jest: `FacialVerification.test.tsx` simula `expo-camera`. El CI (`.github/workflows/frontend-ci.yml`) corre las tres verificaciones en cada PR que toque la app.

---

## Estado del deploy

El frontend **no tiene un deploy en producción resuelto**.

El enfoque con Docker + Expo no funcionó para producción (la imagen Docker de Expo no sirve para distribución de apps nativas). El backend sí estuvo desplegado en AWS ECS; el frontend se usó vía Expo Go durante el período de demo.

El camino correcto para un deploy futuro es **Expo EAS Build** (genera `.apk` / `.ipa`) con **EAS Update** para actualizaciones OTA.
