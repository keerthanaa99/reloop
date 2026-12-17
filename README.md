# ReLoop — Returns Triage & Disposition

ReLoop is a MERN returns triage application for a business's returns desk: register a returned item, record an inspection assessment, compare deterministic recovery options, record a decision (or justified override), and track the item through enforced lifecycle transitions to closure.

## Problem

Disposition decisions at a returns desk are often inconsistent and undocumented. ReLoop addresses this with fixed valuation rules, visible revenue/cost/net-value arithmetic for all four recovery options, a required reason for any override, and a timestamped history of every step.

## Features

- **Authentication**: JWT-based login (`bcryptjs` password verification, `/api/auth/login`, `/api/auth/me`) with rate limiting on login.
- **Returns Management**: Register returns, search by escaped product ID/name, filter by status and category, paginate (up to 50 per page), and edit registration fields while `RECEIVED`.
- **Deterministic Recommendation Engine**: Evaluates `RESELL`, `REPAIR`, `RECYCLE`, and `DISPOSE` in fixed order using centralized rules (`RULES_VERSION = 1.0.0`) and selects the eligible option with the highest net value.
- **Decision & Override Controls**: Accepts the recommended option or overrides to another eligible option with a mandatory 10+ character reason (checking eligibility before the reason).
- **Enforced Lifecycle & Concurrency**: Allows only valid transitions, supports re-assessment from `INSPECTED`, `DECIDED`, and `IN_REPAIR` (clearing stale decisions on `DECIDED`/`IN_REPAIR`), records every change in `history`, and detects concurrent saves (`optimisticConcurrency` → `409 CONFLICT`).
- **Dashboard & Analytics**: MongoDB `$facet` aggregation (`/api/analytics/summary`) powering KPI cards, INR-formatted Recharts visualizations (supporting negative net values), and recent returns.

## Tech Stack

- **Client**: React 19, Vite 6, React Router 7, Tailwind CSS v4 (`@tailwindcss/vite`), Recharts 3
- **Server**: Node.js (`>=22.0.0`, ES modules), Express 5, Mongoose 9, Zod 4, Helmet, CORS, `express-rate-limit`, `bcryptjs`, `jsonwebtoken`
- **Database & Testing**: MongoDB Atlas, Vitest, Supertest, `mongodb-memory-server`

## Architecture

```text
React SPA (client/src)
  pages (lazy-loaded Dashboard & Analytics) -> components -> api client (fetch + Bearer JWT)
        | HTTPS, JSON
Express 5 API (server/src)
  trust proxy (1) -> helmet -> cors (CLIENT_ORIGIN) -> json (100kb) -> auth -> validate (Zod -> req.validated)
  routes -> controllers -> services -> Mongoose models (User, ReturnItem)
                              |-> domain/engine.js (pure functions)
                              |-> domain/lifecycle.js (pure functions)
  central error handler ({ error: { code, message, details } })
        |
MongoDB
```

- `server/src/app.js` builds and exports the Express app without binding a port so Supertest can load it directly.
- `server/src/server.js` validates environment variables, connects to MongoDB, and then listens on `PORT`.
- `server/src/domain/` (`rules.js`, `engine.js`, `lifecycle.js`) has no Express, Mongoose, environment, or clock dependencies.

## Screenshots

### Dashboard
![ReLoop Dashboard](docs/screenshots/dashboard.png)

### Returns List
![ReLoop Returns List](docs/screenshots/returns-list.png)

### Recommendation Breakdown
![ReLoop Item Recommendation](docs/screenshots/item-recommendation.png)

### Lifecycle & Timeline
![ReLoop Item Lifecycle](docs/screenshots/item-lifecycle.png)

### Analytics
![ReLoop Analytics](docs/screenshots/analytics.png)

## Local Setup

1. **Install dependencies** in both apps:
   ```bash
   cd server && npm install
   cd ../client && npm install
   ```
2. **Create environment files** from `.env.example` in `server/` and `client/`:
   ```bash
   cp server/.env.example server/.env
   cp client/.env.example client/.env
   ```
3. **Seed the demo user and sample returns** (from `server/`):
   ```bash
   npm run seed:user
   npm run seed
   ```
4. **Start both apps** in development mode:
   ```bash
   # Terminal 1 (server/)
   npm run dev

   # Terminal 2 (client/)
   npm run dev
   ```
5. Open `http://localhost:5173`.

## Environment Variables

Do not commit `.env` files. Only `.env.example` templates belong in git.

### Server (`server/.env`)
- `PORT` — HTTP port (defaults to `5000` if omitted)
- `NODE_ENV` — Runtime mode (`development`, `production`, `test`)
- `MONGODB_URI` — MongoDB connection string (required)
- `JWT_SECRET` — Signing secret, minimum 32 characters (required)
- `JWT_EXPIRES_IN` — JWT expiry duration (defaults to `8h`)
- `CLIENT_ORIGIN` — Allowed CORS origin URL; wildcard `'*'` is rejected at startup (required)
- `SEED_USER_EMAIL` — Demo user email used by `seed:user` and `seed`
- `SEED_USER_PASSWORD` — Demo user password used by `seed:user` (never printed)

### Client (`client/.env`)
- `VITE_API_URL` — Base URL of the Express API (e.g. `http://localhost:5000/api`)

## Seeding

- `npm run seed:user` (`server/scripts/seed-user.js`) creates or updates the demo user from `SEED_USER_EMAIL` and `SEED_USER_PASSWORD` without printing the password.
- `npm run seed` (`server/scripts/seed.js`) keeps the demo user, clears `ReturnItem`, and seeds 10 returns (`RL-0001` through `RL-0010`) by calling `returns.service.js` so all recommendations, net values, and history entries are produced by the engine and lifecycle functions.
- `scripts/seed.js` refuses to run when `NODE_ENV=production` unless `--force` is passed.

## Tests & Build

All server unit and API integration tests use Vitest, Supertest, and `mongodb-memory-server` (isolated from Atlas):

```bash
cd server
npm test
```

Build the client production bundle:

```bash
cd client
npm run build
```

## REST API

Base path: `/api`. All routes except `/api/health` and `/api/auth/login` require `Authorization: Bearer <token>`.

| Method | Path | Auth | Purpose | Success |
| --- | --- | --- | --- | --- |
| `GET` | `/health` | No | API status and Mongoose connection state | `200` |
| `POST` | `/auth/login` | No | Authenticate user and issue JWT | `200` |
| `GET` | `/auth/me` | Yes | Return authenticated user profile | `200` |
| `POST` | `/returns` | Yes | Register a new return (`RECEIVED`) | `201` |
| `GET` | `/returns` | Yes | Filter (`status`, `category`, `search`) and paginate (`page`, `limit` ≤ 50) | `200` |
| `GET` | `/returns/:id` | Yes | Fetch a single return with populated user refs and history | `200` |
| `PATCH` | `/returns/:id` | Yes | Edit registration fields while status is `RECEIVED` | `200` |
| `PUT` | `/returns/:id/assessment` | Yes | Record or re-run inspection assessment and recommendation | `200` |
| `POST` | `/returns/:id/decision` | Yes | Accept recommendation or override with reason | `200` |
| `POST` | `/returns/:id/transitions` | Yes | Execute valid manual lifecycle transition | `200` |
| `GET` | `/analytics/summary` | Yes | Return aggregated counts, recovery totals, and breakdowns | `200` |

### Error Response Shape & Codes

Errors use `{ "error": { "code": "...", "message": "...", "details": [] } }`:

- `400 VALIDATION_ERROR`: Invalid Zod/Mongoose input, malformed JSON, invalid ObjectId, unknown body/query fields, or override reason under 10 characters.
- `401 UNAUTHORIZED`: Missing, invalid, or expired JWT, or invalid login credentials.
- `404 NOT_FOUND`: Unknown route or return ID.
- `409 DUPLICATE_PRODUCT_ID`: Duplicate `productId`.
- `409 INVALID_TRANSITION`: Disallowed edit or lifecycle transition.
- `409 CONFLICT`: Optimistic concurrency `VersionError` or duplicate unique field (e.g., user email).
- `413 PAYLOAD_TOO_LARGE`: JSON body exceeding `100kb`.
- `422 INELIGIBLE_ACTION`: Decision selects an ineligible option (e.g., hazard item → `RESELL`).
- `429 RATE_LIMITED`: Login rate limit exceeded (20 requests per 15 minutes per IP).
- `500 INTERNAL_ERROR`: Unhandled error without stack traces in response.

## Recommendation Engine Rules & Assumptions

All rates and costs live in `server/src/domain/rules.js` (`RULES_VERSION = '1.0.0'`):

| Assumption | Value |
| --- | --- |
| Resale share by cosmetic grade `A` / `B` / `C` / `D` | `85%` / `70%` / `50%` / `30%` |
| Resale share after repair | `75%` |
| Scrap share (`ELECTRONICS` / `APPLIANCE` / `FURNITURE` / `APPAREL` / `OTHER`) | `8%` / `10%` / `5%` / `2%` / `3%` |
| Handling cost (`RESELL` / `REPAIR` / `RECYCLE`) | `₹200` / `₹300` / `₹200` |
| Disposal cost (`DISPOSE`) | `₹100` |

| Option | Eligibility | Net Value Formula (`round(revenue) - cost`) |
| --- | --- | --- |
| `RESELL` | No safety hazard, `WORKING`, no missing parts | `round(originalPrice * gradeShare) - 200` |
| `REPAIR` | No safety hazard, not `NOT_REPAIRABLE`, and (`FAULTY` or missing parts or grade `C`/`D`) | `round(originalPrice * 0.75) - repairCost - missingPartsCost - 300` |
| `RECYCLE` | Always | `round(originalPrice * scrapShare) - 200` |
| `DISPOSE` | Always | `-100` |

- Options are evaluated in fixed order `RESELL`, `REPAIR`, `RECYCLE`, `DISPOSE`, and ties keep the earlier option.
- `"Repairable"` means `functionalStatus !== 'NOT_REPAIRABLE'`; `REPAIR` represents repair followed by resale.
- Overriding to another eligible option requires an `overrideReason` of at least 10 characters; eligibility is checked before the reason, and `overrideReason` is ignored when accepting the recommended action.

## Lifecycle Rules

Status changes only through `assessment`, `decision`, and `transitions` endpoints:

- **Assessments (`PUT /api/returns/:id/assessment`)**: Allowed from `RECEIVED`, `INSPECTED`, `DECIDED`, and `IN_REPAIR` → `INSPECTED`. Re-assessing from `DECIDED` or `IN_REPAIR` clears `decision`. Every assessment adds a `history` entry.
- **Decisions (`POST /api/returns/:id/decision`)**: Allowed from `INSPECTED` → `DECIDED`.
- **Manual Transitions (`POST /api/returns/:id/transitions`)**:
  - `DECIDED` → `IN_REPAIR` (decision `REPAIR`), `SOLD` (`RESELL`), `RECYCLED` (`RECYCLE`), or `DISPOSED` (`DISPOSE`).
  - `IN_REPAIR` → `REPAIRED` (sets `repairedAt`).
  - `REPAIRED` → `SOLD`.
  - Manual transitions never set `INSPECTED` or `DECIDED`.
- **Final Statuses**: `SOLD`, `RECYCLED`, and `DISPOSED` are terminal.

## Security & Trade-offs

- **JWT Storage Trade-off**: The client stores the JWT in `localStorage` for SPA simplicity; an XSS vulnerability could read it. An `HttpOnly` cookie with CSRF protection is the production alternative.
- **Transport & Headers**: `helmet` security headers, `100kb` JSON body cap, `cors` locked to `CLIENT_ORIGIN` (with `'*'` rejected at startup), and `app.set('trust proxy', 1)` for reverse-proxy IP resolution.
- **Input & Auth Hardening**: Strict Zod schemas reject unknown fields (such as `status`) and query-operator objects; search input is regex-escaped; login returns identical `401` errors for unknown email and wrong password; `passwordHash` uses `select: false` and is never returned by the API; login is rate-limited (`20` requests / `15` minutes).

## Limitations

- Rates and handling/disposal costs are static demo assumptions; market demand, dynamic resale pricing, and repair failure probabilities are not modelled.
- Recycling and disposal outcomes are tracked without claiming CO2 or environmental savings figures.
- Single user role only; no user self-registration screen, item deletion, or image upload support.

## Deployment

### Backend on Render

1. Create a **Web Service** on Render connected to this repository.
2. Set **Root Directory** to `server`.
3. Set **Build Command** to `npm install` and **Start Command** to `npm start`.
4. Configure environment variables on Render: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (32+ random characters), `JWT_EXPIRES_IN=8h`, `CLIENT_ORIGIN` (your Vercel URL, e.g. `https://<app>.vercel.app`), `SEED_USER_EMAIL`, `SEED_USER_PASSWORD`.
5. Deploy and verify `GET https://<render-service>.onrender.com/api/health` returns `status: "ok"` and `database.connected: true`.
6. Optionally run `npm run seed:user` (and `npm run seed -- --force` if loading demo returns) once from the Render Shell.

### Frontend on Vercel

1. Import the repository into Vercel and set **Root Directory** to `client`.
2. Framework Preset: **Vite** (`npm run build`, output directory `dist`). `client/vercel.json` rewrites all routes to `/index.html` so browser refreshes on deep routes work.
3. Set `VITE_API_URL` to `https://<render-service>.onrender.com/api`.
4. Deploy and ensure `CLIENT_ORIGIN` on Render matches the deployed Vercel origin.

## AI Development Experience (Code0)

As recorded in [docs/AI_USAGE.md](docs/AI_USAGE.md), **Antigravity** generated the application implementation across phased prompts based on `docs/BLUEPRINT.md`, **Claude** assisted with the blueprint, phased prompts, debugging, and review, and **Code0** (OpenRouter, Auto (free), Code-Zero agent) was used for the three review activities logged in [docs/CODE0_LOG.md](docs/CODE0_LOG.md):

1. **Review of engine and lifecycle rules** (`docs/code0-1.png`)
   - **Task**: Find missing edge cases, contradictions, or unclear rules in sections 7 and 8 of `docs/BLUEPRINT.md`.
   - **How Code0 helped**: Produced working notes highlighting several possible issues in the recommendation engine and lifecycle rules.
   - **What I independently verified**: Recalculated the router case by hand (repair `-600`, recycle `-40`, dispose `-100`), compared Code0's claims with sections 5 and 6, and cross-checked findings with Claude. Accepted defining `"repairable"` and recording re-assessments in history; rejected the claims that the router chooses Repair (Recycle is higher), that scrap shares need to total 100% (they are per category), and that reason and user fields were missing (both are in sections 5 and 6).
   - **Final outcome**: Asked Antigravity to clarify the accepted rules in the blueprint and code.

2. **Test coverage review of returns API** (`docs/code0-2.png`)
   - **Task**: Find up to 3 untested cases in `returns.test.js` and `returns.service.js` with input, expected result, and code line.
   - **How Code0 helped**: Flagged the repair-failed flow, a successful override, and an unknown status.
   - **What I independently verified**: Compared each finding with blueprint sections 8 and 10 and the existing tests. Accepted adding a test for a successful override; rejected testing repair failure via `/transitions` (it happens through assessment) and expecting an unknown status to return `409` (it is a validation error, `400`).
   - **Final outcome**: Added the successful override test and the suite passed (55 tests at that stage).

3. **Security review of the server** (`docs/code0-3.png`)
   - **Task**: Find up to 4 security problems in `server/src` with file, line, reproduction, and fix.
   - **How Code0 helped**: Reported findings on rate limiting, repair cost validation, CORS wildcard, and the duplicate-ID message.
   - **What I independently verified**: Tested repair cost `0` in the app and reviewed which routes require a token along with the existing validation test. Accepted refusing `CLIENT_ORIGIN="*"`; rejected the other three (login is already rate-limited, the validator already blocks cost `0`, and the duplicate-ID message is visible only to signed-in users).
   - **Final outcome**: `CLIENT_ORIGIN="*"` is now rejected on startup with a test (61 tests passed).

