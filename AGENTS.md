# Repository Guidelines

## Project Structure & Module Organization

This is a React 19/Vite client with an Express/Prisma API backed by SQLite for local development. The repository uses npm workspaces:

- `client/src/` contains pages, reusable components, Context API state, API services, and CSS Modules.
- `server/src/` contains MVC-style controllers, routes, middleware, services, and utilities.
- `server/prisma/` owns the SQLite Prisma schema and admin seed.

Keep new UI components in `client/src/components/`; colocate each component's CSS Module where practical. Payment files are written to `server/uploads/payment/` and must never be committed.

## Build, Test, and Development Commands

- `npm install` installs the locked project dependencies described in `package.json`.
- `npm run dev` starts the client and API concurrently.
- `npm run build` creates the client production bundle.
- `npm run db:generate` generates the Prisma client; `npm run db:push` applies the local SQLite schema.

Run `npm run build` before submitting changes to catch bundling and import errors. No automated test or lint command is currently configured.

## Coding Style & Naming Conventions

Use JavaScript with JSX, two-space indentation, single quotes, and no semicolons. Use PascalCase for React files/components and camelCase for functions and variables. Do not add inline styles; use CSS Modules for component/page styling.

Keep client routes in `client/src/App.jsx`, reuse `client/src/services/api.js` for requests, and put validation at the form/API boundary. Keep secrets in `server/.env`; never expose JWT secrets or credentials to the client.

## Testing Guidelines

There is no test framework configured yet. Manually verify all six registration steps, validation, payment upload, generated PDF, admin authentication, status changes, and mobile-width layouts. If adding tests, colocate them as `Component.test.jsx` and add their command to `package.json`.

## Commit & Pull Request Guidelines

This checkout does not include Git history, so no repository-specific commit convention can be inferred. Use short imperative commit subjects, such as `Add phone number validation`. Keep commits focused.

For pull requests, include a concise summary, manual verification steps, linked issue if applicable, and screenshots for visual or responsive UI changes. Confirm `npm run build` succeeds before requesting review.
