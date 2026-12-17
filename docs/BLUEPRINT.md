# ReLoop Development Blueprint


## 1. Project overview

ReLoop is a returns triage tool for a business's returns desk: register a return, inspect it, compare recovery options, decide, and track it to closure. Deadline: 18 December 2026.

- **User:** a returns desk employee. One role only.
- **Problem:** disposition decisions are inconsistent and undocumented.
- **Answer:** fixed rules, visible arithmetic, a required reason for any override, and a history of every step.
- **Sustainability:** recycling and disposal outcomes are recorded. No CO2 or environmental savings figures are claimed.

**Interview pitch:** "The same inputs always give the same recommendation, and I can show every number behind it."

## 2. MVP scope

| Module | In scope |
| --- | --- |
| Login | One seeded user, JWT, hashed password |
| Returns | Register, list, search, filter, paginate, edit while Received |
| Assessment | Functional status, cosmetic grade, safety hazard, missing parts and cost, repair cost |
| Engine | All four options with eligibility, net value and reason |
| Decision | Accept or override with a reason |
| Lifecycle | Enforced transitions and timestamped history |
| Dashboard | Counts, total estimated recovery, two charts |
| Analytics | Recovery value by action and category, disposition split, pending by status, recovery rate |

**Out of scope:** registration screen, roles, deletion, image uploads, payments, marketplace, ML, chatbot, emails, real-time updates, multiple companies, Redux, TypeScript, Docker.

**Cut order if late:** analytics page extras, then edit, then pagination. Never cut tests for the engine and transitions.

## 3. Architecture

```text
React (Vite, Tailwind, Recharts)
  pages -> components -> api client (fetch + token)
        | HTTPS, JSON
Express
  middleware: helmet, cors, json, auth, validate
  routes -> controllers -> services -> Mongoose models
                              |-> engine (pure functions)
                              |-> lifecycle (pure functions)
  error handler
        |
MongoDB Atlas
```

| Layer | Job | Why it matters |
| --- | --- | --- |
| Routes | Map URL to middleware and controller | Easy to read |
| Controllers | Read request, send response | No business logic |
| Services | Database work and business flow | One place per use case |
| Engine and lifecycle | Plain functions, no Express or Mongoose | Unit-testable |
| Client state | useState plus a small data-fetching hook; auth in Context | No state library needed |

JavaScript with ES modules throughout. Express 5 forwards errors from async handlers to the error handler, so no try/catch wrapper is needed.

## 4. Folder structure

```text
reloop/
  client/
    src/
      api/          client.js, returns.js, analytics.js, auth.js
      components/   ui/, returns/, charts/, layout/
      context/      AuthContext.jsx
      hooks/        useFetch.js
      pages/
      utils/        format.js, constants.js
      App.jsx, main.jsx, index.css
  server/
    src/
      config/       env.js, db.js
      models/       User.js, ReturnItem.js
      routes/       auth.routes.js, returns.routes.js, analytics.routes.js
      controllers/
      services/     returns.service.js, analytics.service.js
      domain/       rules.js, engine.js, lifecycle.js
      validators/
      middleware/   auth.js, validate.js, error.js
      utils/        ApiError.js
      app.js        builds the Express app
      server.js     connects and listens
    scripts/seed.js
    tests/
  docs/             BLUEPRINT.md, CODE0_LOG.md, AI_USAGE.md
  README.md, .gitignore
```

Keeping `app.js` apart from `server.js` lets tests load the app without opening a port.

## 5. MongoDB schemas

Two collections. Assessment, recommendation, decision and history are embedded in the return because they are read together and belong to one item. History is small and bounded here.

```js
User {
  name: String, required
  email: String, required, unique, lowercase
  passwordHash: String, required, select: false
}

ReturnItem {
  productId: String, required, unique, uppercase      // e.g. RL-0001
  productName: String, required
  category: ELECTRONICS | APPLIANCE | FURNITURE | APPAREL | OTHER
  originalPrice: Number, required, min 1               // whole rupees
  returnReason: String, required
  returnDate: Date, required
  status: RECEIVED | INSPECTED | DECIDED | IN_REPAIR | REPAIRED |
          SOLD | RECYCLED | DISPOSED                   // default RECEIVED
  assessment: {
    functionalStatus: WORKING | FAULTY | NOT_REPAIRABLE
    cosmeticGrade: A | B | C | D
    safetyHazard: Boolean
    missingParts: [String]
    missingPartsCost: Number
    repairCost: Number
    notes: String
    assessedBy: ObjectId -> User, assessedAt: Date
  }
  recommendation: {
    action: RESELL | REPAIR | RECYCLE | DISPOSE
    options: [{ action, eligible, revenue, cost, netValue, reason }]
    summary: String, rulesVersion: String, generatedAt: Date
  }
  decision: {
    action, netValue, isOverride, overrideReason,
    decidedBy: ObjectId -> User, decidedAt
  }
  repairedAt: Date
  history: [{ from, to, note, by: ObjectId -> User, at: Date }]
}
options: { timestamps: true, optimisticConcurrency: true }
indexes: productId (unique), status, createdAt
```

**Relationship:** many history entries, assessments and decisions reference one User. `optimisticConcurrency` makes a second simultaneous save fail instead of silently overwriting; return that as 409.

## 6. REST API

Base path `/api`. All routes except health and login need `Authorization: Bearer <token>`.

| Method | Path | Body or query | Success |
| --- | --- | --- | --- |
| GET | /health | none | 200 |
| POST | /auth/login | email, password | 200 token, user |
| GET | /auth/me | none | 200 user |
| POST | /returns | productId, productName, category, originalPrice, returnReason, returnDate | 201 item |
| GET | /returns | status, category, search, page, limit | 200 list |
| GET | /returns/:id | none | 200 item |
| PATCH | /returns/:id | registration fields, only while Received | 200 item |
| PUT | /returns/:id/assessment | assessment fields | 200 item with recommendation |
| POST | /returns/:id/decision | action, overrideReason | 200 item |
| POST | /returns/:id/transitions | to, note | 200 item |
| GET | /analytics/summary | none | 200 summary |

```json
POST /api/auth/login
{ "email": "demo@reloop.test", "password": "<seed password>" }
-> { "data": { "token": "<jwt>", "user": { "name": "Demo User", "email": "demo@reloop.test" } } }

POST /api/returns
{ "productId": "RL-0001", "productName": "Headphones", "category": "ELECTRONICS",
  "originalPrice": 10000, "returnReason": "No sound on left side", "returnDate": "2026-12-14" }
-> { "data": { "_id": "...", "productId": "RL-0001", "status": "RECEIVED" } }

PUT /api/returns/:id/assessment
{ "functionalStatus": "FAULTY", "cosmeticGrade": "B", "safetyHazard": false,
  "missingParts": [], "missingPartsCost": 0, "repairCost": 1500, "notes": "" }
-> { "data": { "status": "INSPECTED", "recommendation": { "action": "REPAIR", "options": [
     { "action": "RESELL", "eligible": false, "netValue": null, "reason": "Item is faulty" },
     { "action": "REPAIR", "eligible": true, "revenue": 7500, "cost": 1800, "netValue": 5700 },
     { "action": "RECYCLE", "eligible": true, "revenue": 800, "cost": 200, "netValue": 600 },
     { "action": "DISPOSE", "eligible": true, "revenue": 0, "cost": 100, "netValue": -100 } ] } } }

POST /api/returns/:id/decision
{ "action": "RECYCLE", "overrideReason": "Repair parts are not available" }
-> { "data": { "status": "DECIDED", "decision": { "action": "RECYCLE", "netValue": 600, "isOverride": true } } }

POST /api/returns/:id/transitions
{ "to": "RECYCLED", "note": "Handed to recycler" }
-> { "data": { "status": "RECYCLED" } }

GET /api/returns?status=RECEIVED&page=1&limit=10
-> { "data": [ ... ], "meta": { "page": 1, "limit": 10, "total": 2 } }

GET /api/analytics/summary
-> { "data": { "total": 10, "pendingInspections": 2, "pendingProducts": 6,
     "repaired": 2, "resold": 2, "recycled": 1, "disposed": 1,
     "totalEstimatedRecovery": 32110, "recoveryRate": 42.9,
     "byAction": [{ "action": "REPAIR", "count": 3, "value": 23150 }],
     "byCategory": [], "byStatus": [] } }

Error shape
{ "error": { "code": "INVALID_TRANSITION", "message": "Cannot move from RECEIVED to SOLD", "details": [] } }
```

## 7. Recommendation engine

The engine picks the eligible option with the highest net value. All rates are **demo assumptions**, kept in `domain/rules.js` and stated in the README.

| Assumption | Value |
| --- | --- |
| Resale share of price by grade A / B / C / D | 85% / 70% / 50% / 30% |
| Resale share after repair | 75% |
| Scrap share: Electronics / Appliance / Furniture / Apparel / Other | 8% / 10% / 5% / 2% / 3% |
| Handling: resell / repair / recycle | ₹200 / ₹300 / ₹200 |
| Disposal cost | ₹100 |

| Option | Eligible when | Net value |
| --- | --- | --- |
| Resell | No hazard, working, no missing parts | price × grade share − 200 |
| Repair and resell | No hazard, repairable, and faulty, or parts missing, or grade C or D | price × 75% − repair cost − parts cost − 300 |
| Recycle | Always | price × scrap share − 200 |
| Dispose | Always | −100 |

"Repairable" means `functionalStatus` is not `NOT_REPAIRABLE`. `REPAIR` means repair, then resell.

```js
options = [resell, repair, recycle, dispose]        // fixed order
each: eligible ? net = round(revenue) - cost : net = null, with a reason
best = first eligible option
for each later eligible option: if (net > best.net) best = it
return { action: best.action, options, summary, rulesVersion }
```

The fixed order breaks ties: resell, repair, recycle, dispose.

| Case | Resell | Repair | Recycle | Dispose | Result |
| --- | --- | --- | --- | --- | --- |
| Electronics ₹10,000, faulty, B, repair ₹1,500 | n/a | 5,700 | 600 | −100 | Repair |
| Electronics ₹10,000, working, B | 6,800 | n/a | 600 | −100 | Resell |
| Appliance ₹25,000, safety hazard | n/a | n/a | 2,300 | −100 | Recycle |
| Electronics ₹2,000, faulty, repair ₹1,800 | n/a | −600 | −40 | −100 | Recycle |
| Apparel ₹800, not repairable | n/a | n/a | −184 | −100 | Dispose |
| Furniture ₹12,000, working, D, repair ₹1,000 | 3,400 | 7,700 | 400 | −100 | Repair |

**Override:** allowed only to another eligible option, with a reason of at least 10 characters. A hazardous item can never be overridden to resale. `isOverride` is true only when the action differs from the recommendation; otherwise `overrideReason` is ignored. Check eligibility before the reason.

**Limits to state honestly:** no market data, demand or repair success rate is modelled.

## 8. Lifecycle rules

Status changes only through the lifecycle service; clients never set `status` directly. `REPAIRED` is added to your list so a finished repair is distinct from one in progress.

| From | To | How | Condition |
| --- | --- | --- | --- |
| Received | Inspected | Assessment | Valid assessment |
| Inspected | Inspected | Assessment | Recalculates |
| Decided | Inspected | Assessment | Re-assessment; clears decision |
| Inspected | Decided | Decision | Eligible action; reason if override |
| Decided | In Repair | Transition | Decision is Repair |
| Decided | Sold | Transition | Decision is Resell |
| Decided | Recycled | Transition | Decision is Recycle |
| Decided | Disposed | Transition | Decision is Dispose |
| In Repair | Repaired | Transition | Sets repairedAt |
| In Repair | Inspected | Assessment | Repair failed; clears decision |
| Repaired | Sold | Transition | None |

Sold, Recycled and Disposed are final. Anything else returns 409. Every assessment (including `INSPECTED` to `INSPECTED`) and every status change adds a history entry with user and time.

## 9. Frontend pages and components

| Route | Page | Main components |
| --- | --- | --- |
| /login | Login | LoginForm |
| / | Dashboard | StatCard, DispositionPie, RecoveryBar, recent returns |
| /returns | Returns list | Filters, ReturnsTable, StatusBadge, Pagination |
| /returns/new | Register | ReturnForm |
| /returns/:id/edit | Edit | ReturnForm |
| /returns/:id | Detail | ProductSummary, AssessmentForm, RecommendationPanel, DecisionForm, LifecycleActions, Timeline |
| /analytics | Analytics | StatCard, charts by action, category and status |

Shared: AppLayout, ProtectedRoute, Button, Field, Select, Spinner, EmptyState, ErrorMessage.

The detail page is the demo centrepiece: it shows only the actions valid for the current status. The server still enforces every rule.

## 10. Validation and errors

Validate with Zod at the API boundary; Mongoose validation is the second layer. The client checks only for convenience.

- Strict schemas: reject unknown fields such as `status`.
- Price is a positive whole number; return date is not in the future.
- Costs are zero or more.
- Repair cost must be above zero whenever repair is an eligible option.
- Missing parts listed means parts cost is required.
- Route ids must be valid ObjectIds.
- In Express 5, `req.query` is read-only: store parsed values in `req.validated`.
- Escape the search text before building a regular expression.

| Case | Status | Code |
| --- | --- | --- |
| Invalid input or override without reason | 400 | VALIDATION\_ERROR |
| Missing or bad token | 401 | UNAUTHORIZED |
| Unknown item | 404 | NOT\_FOUND |
| Duplicate product ID | 409 | DUPLICATE\_PRODUCT\_ID |
| Invalid transition | 409 | INVALID\_TRANSITION |
| Saved by someone else | 409 | CONFLICT |
| Ineligible action | 422 | INELIGIBLE\_ACTION |
| Anything else | 500 | INTERNAL\_ERROR, no stack trace sent |

The client shows field errors beside inputs, a banner for other failures, and logs out on 401.

## 11. Testing

Vitest for unit tests, Supertest with mongodb-memory-server for API tests. Work out expected numbers by hand.

| Area | Test | Expected |
| --- | --- | --- |
| Engine | Six cases in section 7 | Exact actions and values |
| Engine | Hazard on a working item | Resell and repair ineligible |
| Engine | Missing part on a working item | Resell ineligible |
| Engine | Equal net values | Earlier option in fixed order wins |
| Lifecycle | Received to Sold | Rejected |
| Lifecycle | Any move from Sold | Rejected |
| Lifecycle | Decided as Recycle, move to In Repair | Rejected |
| API | No token | 401 |
| API | Duplicate product ID | 409 |
| API | Body contains status | 400 |
| API | Override without reason | 400 |
| API | Override hazard item to Resell | 422 |
| API | Register, assess, decide, repair, sell | Sold with full history |
| Analytics | Seed data | Totals in section 14 |

Manually check: empty database, server down, narrow screen, page refresh while logged in.

## 12. Security

- bcryptjs password hashes; never returned by the API.
- JWT with expiry; secret only in environment variables.
- express-rate-limit on login; same error for wrong email and wrong password.
- helmet, a CORS origin allow-list, JSON body limit of 100 kb.
- Zod rejects objects where strings are expected, which blocks query-operator injection.
- `.env` in `.gitignore` before the first commit.
- React escapes text by default; no `dangerouslySetInnerHTML`.

**Known trade-off:** the token is kept in localStorage for simplicity, so an XSS flaw could read it. An httpOnly cookie with CSRF protection is the production alternative. Say this in the interview and README.

## 13. Environment variables

Commit `.env.example` files only.

```text
# server/.env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb+srv://<user>:<password>@<cluster>/reloop
JWT_SECRET=<at least 32 random characters>
JWT_EXPIRES_IN=8h
CLIENT_ORIGIN=http://localhost:5173
SEED_USER_EMAIL=demo@reloop.test
SEED_USER_PASSWORD=<choose one>

# client/.env
VITE_API_URL=http://localhost:5000/api
```

Anything starting `VITE_` is visible in the browser, so never put a secret there.

## 14. Seed data

The seed script stores inputs only and calls the same services as the API, so every value comes from the engine. All items are invented. It clears the collections, so it must refuse to run when `NODE_ENV=production` unless explicitly forced.

| ID | Item, category, price | Assessment | Final status |
| --- | --- | --- | --- |
| RL-0001 | Headphones, Electronics, 10000 | Faulty, B, repair 1500 | Sold |
| RL-0002 | Speaker, Electronics, 10000 | Working, B | Sold |
| RL-0003 | Heater, Appliance, 25000 | Faulty, B, hazard | Recycled |
| RL-0004 | Router, Electronics, 2000 | Faulty, C, repair 1800 | Decided |
| RL-0005 | Jacket, Apparel, 800 | Not repairable, D | Disposed |
| RL-0006 | Chair, Furniture, 12000 | Working, D, repair 1000 | In Repair |
| RL-0007 | Mixer, Appliance, 4000 | Working, A | Inspected |
| RL-0008 | Monitor, Electronics, 15000 | Working, A, stand missing (700), repair 500 | Repaired |
| RL-0009 | Desk, Furniture, 8000 | None | Received |
| RL-0010 | Tablet, Electronics, 18000 | None | Received |

Every decision follows the recommendation.

**Expected dashboard:** 10 returns, 2 pending inspections, 6 open, 2 repaired, 2 sold, 1 recycled, 1 disposed, ₹32,110 estimated recovery, 42.9% recovery rate.

**Definitions:** repaired = has repairedAt. Estimated recovery = sum of decision net values. Recovery rate = that sum ÷ original price of decided items.

## 15. Antigravity roadmap

Run one phase at a time. After each: run it, read the diff, be able to explain it, commit.

| Phase | Work | Done when | Rough hours |
| --- | --- | --- | --- |
| 1 | Scaffold client and server, health check | Both start; page shows API and database OK | 1 |
| 2 | Engine and lifecycle functions with tests | Section 7 cases pass | 2.5 |
| 3 | Models, auth, error handling | Login works with a seeded user | 2.5 |
| 4 | Returns, assessment, decision, transition APIs | API tests pass | 4 |
| 5 | Frontend layout, login, list, register | Returns created from the browser | 3 |
| 6 | Detail page | Full lifecycle works in the browser | 4 |
| 7 | Seed, analytics API, dashboard, charts | Totals match section 14 | 3 |
| 8 | Hardening and UI states | Manual checks pass | 2 |
| 9 | Deploy and README | Fresh clone and live URL work | 3 |

**Code0 alongside:** review this blueprint in its planning mode before Phase 2, use it for test cases in Phase 4, a real bug when one appears, a security review in Phase 8 and a final change review in Phase 9. Log each in `docs/CODE0_LOG.md` as it happens.

**Setup warning:** one [candidate's test report](https://github.com/udit-jhanjhariya/frigga-code0-qa-assesment) found Code0 was not available from Antigravity's extension registry. Try it early; if it fails, install it in official VS Code and open the same project folder.
