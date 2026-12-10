# CLAUDE.md — Wask-Business-App (Web de proveedores)

> Contexto para asistentes de IA. Portal web para **ADMIN** y **BUSINESS_OWNER**.
> Consume `API-Wask` (ver su `CLAUDE.md` para el contrato de API completo).

## Qué es

Portal web (React) donde:
- **BUSINESS_OWNER** gestiona su tienda: cambia datos del negocio, crea productos, stock, ve pedidos y ventas.
- **ADMIN** aprueba/rechaza negocios y productos, ve reportes globales.

Los productos y tiendas que aquí se crean son los que el **cliente ve en la app móvil** (`App-Frontend-Wask`).
`CUSTOMER` y `DELIVERY` están **bloqueados** en este portal (usan la app móvil).

## Stack

- React 19 + TypeScript + Vite 8
- React Router v7
- Tailwind CSS v4 (+ PostCSS)
- Lucide React (iconos)
- Sin librería de estado global: **React Context + hooks**

## Comandos

```bash
npm install
npm run dev       # Vite → http://localhost:5173
npm run build     # tsc -b && vite build
npm run lint
npm run preview
```

## Variables de entorno (.env en la raíz)

```
VITE_API_BASE_URL=http://localhost:3000/api/v1   # requerido
VITE_APP_NAME=Wask Business App
VITE_ENABLE_MOCKS=false
```
Usar `import.meta.env`, nunca `process.env`. Todas las públicas empiezan con `VITE_`.

## Estructura

```
src/
├── App.tsx                 # rutas (/admin/*, /business/*) con ProtectedRoute por rol
├── main.tsx
├── context/AuthContext.tsx # sesión global: login, logout, user, isLoading
├── components/
│   ├── ProtectedRoute.tsx  # verifica auth + rol requerido
│   ├── AsyncSection.tsx    # envoltura loading/error/retry
│   ├── admin/              # AdminLayout, Sidebar, Header, RequestTable
│   └── business/           # BusinessLayout, Sidebar, Header, StatsCard, ProductTable...
├── pages/
│   ├── admin/     # Dashboard, Solicitudes, Proveedores, Productos, Pedidos, Repartidores, Reportes, Configuracion
│   └── business/  # BusinessDashboard, Productos, Pedidos, Entregas, Ventas, Inventario, Reportes, Configuracion
├── components/orders/      # OrderStatusBadge, OrderDetailDrawer, orderFormat (labels, dinero, pago)
├── components/reports/     # SalesReport (KPIs, ventas mensuales, top productos) — Ventas y Reportes
├── services/               # capa API (una función por endpoint)
├── hooks/useApiResource.ts # { data, loading, error, refetch({silent}) } + usePolling(refetch, ms)
└── types/api.ts            # tipos del contrato (User, Business, Product, Order...)
```

## Capa de red (services/)

- **`apiClient.ts`**: cliente fetch tipado. Métodos `get/post/patch/put/delete`.
  - Agrega `Authorization: Bearer` automáticamente (salvo `skipAuth`).
  - En 401 hace **un** intento de refresh (`/auth/refresh-token`) y reintenta; si falla, limpia tokens y redirige a `/`.
  - Desenvuelve el envelope `{ success, data }` y devuelve `data`. Lanza `ApiError` en fallo.
- **`env.ts`**: lee `VITE_*`. Exige `VITE_API_BASE_URL`.
- **`tokenStorage.ts`**: access/refresh token en localStorage.
- Servicios: `authService, productsService, ordersService, businessService, dashboardService, usersService,`
  `inventoryService, analyticsService, notificationsService, settingsService, suppliersService(deprecado)`.

## Auth y roles

- Login llama `/auth/login` → guarda tokens → `/users/me` para el usuario.
- `AuthContext.buildLoginError` bloquea CUSTOMER/DELIVERY y estados PENDING/SUSPENDED/REJECTED.
- Solo entran `ADMIN` y `BUSINESS_OWNER` con negocio válido.
- Registro (`/auth/register-business-owner`) crea cuenta PENDING; **no** emite tokens (espera aprobación admin).

## Contrato de API (resumen — ver CLAUDE.md del backend)

Base: `/api/v1`. Envelope `{ success, data, timestamp }`. El backend usa `forbidNonWhitelisted`:
**enviar solo los campos del DTO** o responde 400.

Endpoints usados: `/auth/*`, `/users/me`, `/business/*`, `/products/*`, `/orders*`,
`/inventory/*`, `/dashboard/summary`, `/admin/overview`, `/analytics/*`, `/notifications`, `/settings`.

## Flujos clave del piloto

- **Pedidos (tienda)** `/business/pedidos`: actualiza cada 20 s y suena un aviso con cada pedido nuevo.
  Acciones por estado: Aceptar / Rechazar (con motivo) → "Listo para recoger" → (sin repartidor WAS-K)
  "Enviar con mi repartidor" → "Marcar entregado". Con repartidor asignado, él marca recogido/entregado.
- **Entregas (tienda)**: despachos en curso con repartidor y progreso.
- **Configuración (tienda)**: abrir/cerrar tienda (`operationalStatus` ACTIVE/PAUSED), logo, dirección de recojo.
- **Productos (tienda)**: crear/editar (marca, ml, % alcohol, foto por URL), archivar, eliminar.
  Al editar se envían **solo los campos cambiados** (cambiar campos visibles devuelve el producto a revisión).
- **Admin**: Dashboard con métricas reales, `/admin/pedidos` (monitor con alertas de demora y cancelar),
  `/admin/repartidores` (aprobar/suspender/crear repartidores), Reportes con `SalesReport`.
- Las campanas del header muestran datos reales (pedidos nuevos / pendientes de aprobación).

## Estado de conexión (2026-10)

- ✅ Contrato alineado con el backend (ciclo de pedidos, repartidores, analíticas numéricas).
- ✅ `resetPassword` envía `{ token, password }` (antes `newPassword` → 400).
- ✅ Dashboard del negocio ya no envía `pageSize` (el backend lo rechazaba con 400).
- Pendiente menor: `suppliersService`, `components/admin/RequestTable.tsx` y los mocks con `VITE_ENABLE_MOCKS`
  no se usan en flujos activos; borrar cuando se toque.

## Convenciones

- Cargar datos con `useApiResource(fetchFn)` + `<AsyncSection>`; para refrescar sin parpadeo `refetch({ silent: true })`.
- Nuevos endpoints → agregar método al service correspondiente (no llamar `fetch` directo en componentes).
- Nuevos tipos → `types/api.ts`. Nuevas rutas → `App.tsx` envueltas en `<ProtectedRoute requiredRole=...>`.
- Helpers (no componentes) en archivos `.ts` aparte: la regla `react-refresh/only-export-components` lo exige.
