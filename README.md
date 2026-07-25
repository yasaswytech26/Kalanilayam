# Kalanilayam Dance Competition Portal

A full-stack portal for dance competition registrations, payment proof review, acknowledgement PDFs, and secure administration.

## Prerequisites

Node.js 20+ and npm are required. The local development database is SQLite, so no database server installation is needed.

## Setup

1. Copy `server/.env.example` to `server/.env`, then set a secure JWT secret and the initial admin credentials.
2. Install packages: `npm install`.
3. Generate Prisma client and create the local database: `npm run db:generate` then `npm run db:push`.
4. Seed the first administrator: `npm run db:seed --workspace server`.
5. Set your UPI ID in `client/src/data/event.js` (`event.upiId`) and drop your UPI QR code image at `client/src/assets/payment-qr.png`, wiring it into the placeholder in `Register.jsx`.
6. Start both apps with `npm run dev`.

The client runs at `http://localhost:5173`; the API runs at `http://localhost:5000`. The SQLite database is created at `server/prisma/dev.db`. Payments are manual UPI transfers verified from an uploaded screenshot and UTR — there is no payment gateway. Production deployment requires a persistent database, HTTPS, and environment-specific secrets.

## Admin access

The seed uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. Change this password before deploying.
