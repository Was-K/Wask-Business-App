<!-- impeccable:product-schema 1 -->
# Product

## Platform

web

## Users

- **Store Owners (`BUSINESS_OWNER`)**: Owners and counter staff at Peruvian liquor stores (*licorerías*), neighborhood *bodegas*, and beverage distributors managing catalog SKUs, multi-branch warehouse stock, incoming customer orders, and sales reports. Frequently used on mobile smartphones in bright daytime or fluorescent store lighting, as well as desktop back-office browsers *(operating context confirmed in brief; specific staff workflows inferred from repository routes)*.
- **Platform Administrators (`ADMIN`)**: WASK operations team verifying new business registrations (RUC/DNI), approving or rejecting submitted products, auditing multi-store analytics, and managing platform settings *(confirmed in `CLAUDE.md` and `src/pages/admin/*`)*.
- **Excluded Roles**: `CUSTOMER` and `DELIVERY` accounts are explicitly blocked from signing into this portal because they use dedicated mobile applications *(confirmed in `src/context/AuthContext.tsx`)*.

## Product Purpose

Provide Peruvian beverage merchants and WASK administrators with a fast, high-legibility operational portal where store owners publish products with photos and branch stock, process and dispatch live delivery orders, transfer inventory across branches, and export sales/inventory reports, while administrators govern marketplace quality and verification.

## Positioning

A unified merchant-and-admin operations portal tailored specifically to Peruvian *licorerías* and *bodegas*—combining multi-warehouse stock transfers, live Socket.IO order alerting, S/ (PEN) pricing with IGV 18% reporting, and admin approval workflows backed by a single strict NestJS/Prisma API *(inferred from `CLAUDE.md`, `API-Wask` contract, and brief)*.

## Operating Context

- **Lighting & Device Conditions**: High ambient store lighting on mobile screens (`390px`+) and counter desktops (`1280px`+), requiring Clean Light Mode (`bg-slate-50` canvas, `bg-white` surfaces, `border-slate-200` dividers, `text-slate-900`/`text-slate-600`, `blue-600` primary actions, high-contrast semantic pills, and zero horizontal viewport overflow).
- **Currency, Locale & Tax**: Spanish (`es-PE`), Peruvian Soles (`S/`), RUC/DNI business identifiers, and 18% IGV breakdowns in tabular exports.
- **Live Operations**: Real-time Socket.IO connection to `/realtime` for incoming order alerts (`orders:created`, `orders:updated`) and stock updates (`stock:*`), with graceful reconnect fallback.

## Capabilities and Constraints

- **Catalog & Media**: Product creation with local image upload (`POST /uploads`), curated beverage/store preset chips (`GET /uploads/presets`), initial warehouse stock assignment, and 1-click availability pause/resume (`POST /products/:id/toggle-availability`) without altering admin `approvalStatus`.
- **Multi-Branch Inventory**: Warehouse filtering (`GET /inventory/warehouses`), item stock assignment/adjustment (`POST /inventory/items`), branch creation (`POST /inventory/warehouses`), and atomic inter-warehouse stock transfers (`POST /inventory/transfer`).
- **Orders & Touch Ergonomics**: Always-visible touch-friendly status action buttons (`PENDING -> PROCESSING -> SHIPPED -> DELIVERED`) on mobile and desktop—no hover-only controls.
- **Reports**: Client-generated UTF-8 BOM semicolon-delimited Excel `.csv` downloads and print-ready PDF summary reports with RUC, dates, IGV 18%, and `S/` totals.
- **Strict API DTOs**: Backend enforces `ValidationPipe` with `whitelist: true` and `forbidNonWhitelisted: true`; requests must strictly omit extraneous or empty unvalidated fields (`VITE_ENABLE_MOCKS=false` in `.env`).
- **Scope Boundary**: Frontend Vite SPA only; port `5173` serves the portal and port `3000` serves `API-Wask`.

## Brand Commitments

- **Name**: `Wask` / `Wask Business` (Peruvian *licorería* & *bodega* merchant ecosystem).
- **Visual Mode (User-Confirmed)**: Clean Light Mode Option A — `bg-slate-50` canvas, `bg-white` surfaces, `border-slate-200` borders, `text-slate-900` headings/data, `text-slate-600` labels, `bg-blue-600` primary CTAs, emerald/amber/red semantic pills (`>=4.5:1` contrast), `tabular-nums` on numeric/currency columns, no decorative blur blobs, and no eyebrow/kicker labels above headings.

## Evidence on Hand

- Existing React 19 + TypeScript + Vite 8 + Tailwind CSS v4 codebase in `src/` with `CLAUDE.md` and `.env` (`VITE_API_BASE_URL=http://localhost:3000/api/v1`).
- Backend contract documented in `CLAUDE.md` and task brief covering `/uploads`, `/uploads/presets`, `/products/:id/toggle-availability`, `/inventory/warehouses`, `/inventory/transfer`, `/analytics/summary`, `/analytics/orders`, and Socket.IO `/realtime`.
- No pre-existing `DESIGN.md` or local product image directory in `Wask-Business-App` (product photos are served from `API-Wask` `/uploads/*.png`).

## Product Principles

1. **Legible Under Store Lighting**: Maintain crisp light-surface contrast (`>=4.5:1`), clear typographic hierarchy, and `tabular-nums` across prices, SKUs, and stock quantities.
2. **Thumb-Ready Operations**: Keep every order transition, product toggle, and navigation drawer reachable and tappable on narrow phone screens without hover dependency.
3. **Strict Contract Discipline**: Send only whitelisted DTO properties, handle legacy/new analytics payload shapes defensively, and surface clear Spanish errors with recovery actions.
4. **Immediate Operational Awareness**: Surface incoming customer orders and stock updates live without requiring manual page reloads, while degrading gracefully if WebSockets disconnect.

## Accessibility & Inclusion

- Semantic `<dialog>` / accessible modal and drawer patterns with `Escape` dismissal, backdrop click close, focus management, and keyboard-scrollable table regions (`tabindex="0"`, `role="region"`).
- Minimum `4.5:1` contrast on body/label/pill text and `>=44px` touch targets on coarse/mobile viewports without horizontal page overflow down to `320px`.
