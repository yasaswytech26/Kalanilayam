# Kalanilayam Dance Competition Portal

A full-stack portal for dance competition registrations, payment proof review, acknowledgement PDFs, and secure administration.

## Prerequisites

Node.js 20+ and npm are required. The local development database is SQLite, so no database server installation is needed.

## Setup

1. Copy `server/.env.example` to `server/.env`, then set a secure JWT secret, the initial admin credentials, and Razorpay test keys (`RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`).
2. Install packages: `npm install`.
3. Generate Prisma client and create the local database: `npm run db:generate` then `npm run db:push`.
4. Seed the first administrator: `npm run db:seed --workspace server`.
5. Start both apps with `npm run dev`.

The client runs at `http://localhost:5173`; the API runs at `http://localhost:5000`. The SQLite database is created at `server/prisma/dev.db`. Use Razorpay Test Mode keys for local testing and Live Mode keys only after completing Razorpay's go-live checklist. Production deployment requires a persistent database, HTTPS, and environment-specific secrets.

## Admin access

The seed uses `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `server/.env`. Change this password before deploying.
