# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Rangos API is a REST backend for food delivery (Express 4 + TypeScript + Mongoose, with Redis as an optional cache).
It started as a QA portfolio; it is now an active development project, and the QA material is a supporting asset.
`docs/qa/` holds the test strategy, test cases per module and numbered bug reports (`docs/qa/bugs/BUG-XXX-*.md`,
indexed in `bug-backlog.md`). `docs/api/` documents endpoints and models. The docs are written in Portuguese.

## Current focus

- Fix the known defects (missing auth on products, orders and establishments routes; validation errors returning 500;
  the `SECRET` vs `JWT_SECRET` mismatch). Use TDD: write a failing test that reproduces the bug, then fix it.
- When a fix resolves a documented bug, update its BUG doc status and `bug-backlog.md`.
- Expand test coverage to the modules without tests, using the planned cases in `docs/qa/test-cases/`.
- One bug or one feature per branch and per commit series.

## Commands

- `npm run dev`: ts-node-dev with path aliases (`src/server.ts`)
- `npm run build`: `tsc && tsc-alias` (rewrites `@/` imports in `dist/`)
- `npm run lint` / `npm run lint:fix` / `npm run format` / `npm run check` (eslint + prettier check)
- `npm test`: Jest, `--runInBand`
- Single test file: `npx jest tests/integration/auth/login.test.ts`
- Single test by name: `npx jest -t "should login successfully"`
- `npm run test:cov`, `npm run test:debug` (`--detectOpenHandles`)
- `npm run populate`: seeds MongoDB from `src/config/data/*.json`

Docker (`./run.sh <cmd>`): `up` (attaches to the api service by default), `seed` (runs populate inside the api container), `build`, `rebuild`, `logs [service]`, `down`, `clean`, `clean:all`, `purge`. Compose runs `api` (dev mode, source bind-mounted), `mongo` and `redis`.

## Architecture

- **Two entrypoints that share one `app`.** `src/config/http.ts` creates the Express app with its middleware (cors, helmet, compression, json). `src/app.ts` mounts the routes and the 404 and error handlers, and does **not** connect to the DB. That is what tests import. `src/server.ts` connects to Mongo and Redis, then calls `listen`. `src/api/index.ts` is the Vercel serverless entry (`vercel.json` rewrites everything to `dist/api/index.js`). It uses `module-alias` for `@/` at runtime.
- **Routing.** `src/routes/index.ts` mounts all routers at the root, so paths are absolute in each router (`/login`, `/establishments/:id`, ...). `addressRouter` and `orderRouter` are nested under both `/user` and `/establishments` (for example `/:entityId/orders`), so one handler serves both entity types. `orderRouter` is also mounted directly, which exposes `GET /orders`. `uploadRoutes.ts` is not registered. Static files are served from `/uploads`.
- **Auth.** `middlewares/checkToken.ts` verifies the Bearer JWT and accepts an id that matches either a `User` or an `Establishment`. It does not attach the decoded entity to `req`. It is applied per route, and many routes lack it (known bugs).
- **Errors.** Controllers call `next(new XError(msg))` with classes from `src/errors` (`BaseError` plus subclasses with fixed statuses). `middlewares/handlesErrors.ts` maps a Mongoose `CastError` to 400, a `ValidationError` to `ValidateError`, and other `BaseError`s to their own `sendResponse`, which returns `{ error: { message, status } }`. Anything else becomes a 500.
- **Uploads.** `config/multer.ts` exports `establishmentsUpload`, `productsUpload` and `usersUpload`, which write to `uploads/<entity>/` as `${Date.now()}-${originalname}` (images only, 8MB). Multipart requests that carry nested objects (`openingHours`, `address`) go through `middlewares/parseJsonFields.ts`.
- **Redis.** `config/redis.ts` is optional: if it can't connect, the app falls back to MongoDB. It caches only `GET /products/top` (key `top-products`, 1h TTL, built by an aggregation over orders) and clears that key on SIGINT/SIGTERM.
- **Orders.** The status flow is enforced in `orderController.updateOrder`: Ordered → Paid → Preparing → Sent → Delivered. `Canceled` is allowed from every status except Sent. Deletion is allowed only while the status is Ordered or Paid.
- **Imports.** The `@/*` alias maps to `src/*` (tsconfig, Jest `moduleNameMapper`, tsc-alias). Tests can also import `tests/...` from the root.

## Tests

Integration tests use Jest, Supertest and `tests/setup.ts`. That file starts a `MongoMemoryServer` for each test file and drops the DB after each test, so no real Mongo or Redis is needed. Build data with the factories in `tests/factories/` (`UserFactory.create()` returns `{ user, plainPassword }`). Response shapes are typed in `tests/types/responses.ts`. Only the auth and user modules have tests so far. The test cases planned for the other modules are in `docs/qa/test-cases/`.

## Gotchas

- Style: Prettier (single quotes, no trailing commas, width 120), eslint airbnb-typescript with type-checked rules. `_` is allowed only for `_id` and unused args or vars prefixed with `_`.
