# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Kalanilayam Dance Competition Portal — a full-stack registration portal (React 19 + Vite client, Express + Prisma/SQLite API) organized as npm workspaces (`client`, `server`). See `AGENTS.md` for coding-style conventions (JSX, 2-space, single quotes, no semicolons, CSS Modules, no inline styles) and `README.md` for first-time setup.

## Commands

Run from the repo root unless noted:

- `npm run dev` — starts client (Vite, `:5173`) and API (nodemon, `:5000`) concurrently.
- `npm run build` — builds the client bundle. **Run this before submitting changes; it is the only automated check** (no test or lint command is configured).
- `npm run db:generate` — regenerate the Prisma client (after any `schema.prisma` edit).
- `npm run db:push` — apply the schema to local SQLite (`server/prisma/dev.db`).
- `npm run db:seed --workspace server` — upsert the admin from `ADMIN_EMAIL`/`ADMIN_PASSWORD`.
- `npm run db:migrate` — `prisma migrate dev` (workspace `server`).

Copy `server/.env.example` → `server/.env` before running; the API reads `JWT_SECRET`, `CLIENT_URL`, and admin seed vars from it.

## Architecture

**Registration is a manual UPI-payment flow, gated on a screenshot upload — there is no payment gateway.** This is the most important and least obvious flow:

1. Client collects the multi-step form in `RegistrationContext` (in-memory only — refreshing loses it).
2. The Payment step (`Register.jsx`) shows the real QR code (`client/src/assets/UPI_QR_Code.jpeg`, click-to-enlarge) and UPI ID (`event.upiId`/`upiPayeeName` in `client/src/data/event.js`, live values, not placeholders). The payer pays manually via any UPI app, then enters the 12-digit UTR/reference number and uploads a screenshot of the payment.
3. `POST /api/registrations` (multipart form: JSON `payload` field + `screenshot` file, via `paymentUpload` multer middleware) is the **only path that creates a registration** — `registrationController.create` requires a file and a `payment.utr` in the payload, then calls `createRegistration`. This is the same endpoint that used to be legacy/disabled; it's now the live flow.
4. Screenshots are stored under `server/uploads/payment/` (never committed) and served statically at `/uploads/payment/<file>` (mounted at the server root, not under `/api`) — the admin dashboard links to them directly.

**Business rules live in `server/src/services/registrationService.js`** and must not be trusted from the client:
- Age and category are computed server-side against the fixed event date **2026-09-06**, from a `DD-MM-YYYY` or `YYYY-MM-DD` date of birth (`parseDate`/`ageFor`). Categories: `<4` Not Eligible (rejected), `≤10` Sub Junior, `≤16` Junior, else Senior.
- Registration numbers are generated as `KDC{year}-0001` (zero-padded, incremented from the latest matching row).
- `DUET` requires `participant2`, and both participants must land in the **same age category** or registration is rejected; performance `duration` must be `00:00`–`06:00`.
- The UTR must match `/^\d{12}$/` and a screenshot path is required, or `createRegistration` rejects with 400.
- `createRegistration` writes `Registration` + related `Participant`/`Guardian`/`Performance`/`Payment` in one nested Prisma create; `includeRegistration` is the shared relation-include used everywhere reads happen. Stored `payment.amount` is `BASE_FEES[competition]` (`SOLO` ₹2000, `DUET` ₹3000) + `CONVENIENCE_FEE` (₹50).

**Registration status** is a free-form string on `Registration.status`, defaulting to `PENDING`. The admin dashboard treats it as a 3-state enum — `PENDING` ("Payment Pending"), `CONFIRMED`, `REJECTED` — changeable at any time via the status dropdown per row (`PATCH /api/admin/registrations/:id/status`); there's no workflow restriction on transitions.

**Slot assignment:** every registration gets `slotNumber` auto-set to `(current row count) + 1` inside `createRegistration` at creation time — it's never null. Admins can reassign both `slotNumber` and `slot` (a performance datetime) via `PATCH /api/admin/registrations/:id/slot` (`adminController.assignSlot`), which validates `slotNumber >= 1`, requires `slot` to be in the future, and 409s on collision against another registration's `slotNumber` or exact `slot` datetime. Because auto-assignment on create and manual reassignment both write the same field, a concurrent new registration can collide with an admin's in-progress manual reassignment. The admin dashboard also builds `wa.me` WhatsApp links to notify guardians of status/slot changes, and CSV export includes slot columns.

**Server layout:** thin controllers → `registrationService` for domain logic → `utils/prisma.js` (singleton client). Routes: `registrationRoutes`, `adminRoutes` mounted under `/api/*` in `server/src/server.js`. All errors are thrown with an attached `.status` and funneled through `middleware/errorHandler.js`; follow that pattern (`throw Object.assign(new Error(msg), { status })`) rather than responding inline.

**Admin auth:** `POST /api/admin/login` returns a JWT (8h expiry). `adminRoutes` applies `requireAdmin` (Bearer token) to everything after `/login` — dashboard, status updates, CSV export. The client stores the token as `kdc_admin_token` in localStorage; `services/api.js` (axios) injects it on every request.

**PDF acknowledgement:** `utils/pdf.js` builds an A4 acknowledgement with a QR code (of the registration number) via `pdf-lib` + `qrcode`, served by `GET /api/registrations/:registrationNumber/pdf`.

**Client:** all routes in `client/src/App.jsx`; public pages wrap in `Layout`, admin pages don't. State via Context API (`RegistrationContext`, `LanguageContext`) — there is no Redux despite any leftover naming elsewhere. All API calls go through `services/api.js`.
