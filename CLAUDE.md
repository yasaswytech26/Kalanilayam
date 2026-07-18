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

Copy `server/.env.example` → `server/.env` before running; the API reads `JWT_SECRET`, `CLIENT_URL`, `RAZORPAY_KEY_ID/SECRET`, and admin seed vars from it.

## Architecture

**Registration is payment-gated through Razorpay, not a form POST.** This is the most important and least obvious flow:

1. Client collects the multi-step form in `RegistrationContext` (in-memory only — refreshing loses it).
2. `POST /api/payments/order` (`paymentController.createOrder`) creates a Razorpay order; fees are fixed server-side (`SOLO` ₹2000, `DUET` ₹3000, sent in paise).
3. After the client completes Razorpay checkout, `POST /api/payments/verify` (`verifyAndRegister`) is the **only path that creates a registration**. It: timing-safe-compares the HMAC signature, re-fetches the order and payment from Razorpay's API to confirm the amount matches the competition and status is `captured`, then calls `createRegistration`.
4. `POST /api/registrations` (`registrationController.create`) is **legacy and intentionally disabled** — it always throws HTTP 410. The `paymentUpload` multer middleware on that route (payment-screenshot upload) is dead flow superseded by Razorpay; don't build on it. Note `AGENTS.md` still describes the old screenshot-upload flow.

**Business rules live in `server/src/services/registrationService.js`** and must not be trusted from the client:
- Age and category are computed server-side against the fixed event date **2026-09-06**. Categories: `<4` Not Eligible (rejected), `≤10` Sub Junior, `≤16` Junior, else Senior.
- Registration numbers are generated as `KDC{year}-0001` (zero-padded, incremented from the latest matching row).
- `DUET` requires `participant2`; performance `duration` must be `00:00`–`06:00`.
- `createRegistration` writes `Registration` + related `Participant`/`Guardian`/`Performance`/`Payment` in one nested Prisma create; `includeRegistration` is the shared relation-include used everywhere reads happen.

**Server layout:** thin controllers → `registrationService` for domain logic → `utils/prisma.js` (singleton client). Routes: `registrationRoutes`, `paymentRoutes`, `adminRoutes` mounted under `/api/*` in `server/src/server.js`. All errors are thrown with an attached `.status` and funneled through `middleware/errorHandler.js`; follow that pattern (`throw Object.assign(new Error(msg), { status })`) rather than responding inline.

**Admin auth:** `POST /api/admin/login` returns a JWT (8h expiry). `adminRoutes` applies `requireAdmin` (Bearer token) to everything after `/login` — dashboard, status updates, CSV export. The client stores the token as `kdc_admin_token` in localStorage; `services/api.js` (axios) injects it on every request.

**PDF acknowledgement:** `utils/pdf.js` builds an A4 acknowledgement with a QR code (of the registration number) via `pdf-lib` + `qrcode`, served by `GET /api/registrations/:registrationNumber/pdf`.

**Client:** all routes in `client/src/App.jsx`; public pages wrap in `Layout`, admin pages don't. State via Context API (`RegistrationContext`, `LanguageContext`) — there is no Redux despite any leftover naming elsewhere. All API calls go through `services/api.js`.
