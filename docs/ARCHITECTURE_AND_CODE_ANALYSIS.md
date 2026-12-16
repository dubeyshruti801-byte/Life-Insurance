# LifeGuard — Full System Architecture & Code Analysis

A complete technical breakdown of the **LifeGuard Life Insurance Policy Lifecycle System** (`backend/`, `web/`, `app/`, `docs/`): architecture, every dependency and why it was chosen, file-by-file code analysis, data & concurrency handling, stateless JWT & multi-tab access token mechanics, RBAC + row-level scoping, and end-to-end business flows.

---

## 1. High-Level System Architecture

```mermaid
flowchart LR
  W["Next.js 16 Web Portal (6 Roles)<br/>httpOnly Cookie + Per-Tab sessionStorage Bearer JWT"] -->|/api/v1/* rewrite| API
  M["Flutter Mobile App (Agent & Customer)<br/>flutter_secure_storage + Bearer JWT"] -->|/api/v1/*| API

  subgraph API["Express 5 Monolith (:4000)"]
    direction TB
    MW["Middleware: helmet → cors → json → cookieParser → requireAuth → requireRole → validate(zod)"]
    RT["19 Route Modules (routes/*.js)"]
    CT["19 Thin Controllers (controllers/*.js)"]
    SV["21 Domain & Core Services (services/*.js)"]
    CL["11 Pure Calculation Modules (calculations/*.js, decimal.js)"]
    JB["Daily Lifecycle Jobs (jobs/dailyJob.js → lapse → maturity → foreclosure)"]
    MW --> RT --> CT --> SV --> CL
    JB --> SV
  end

  SV -->|"mysql2/promise Pool + Parameterised SQL (?)"| DB[(MySQL 8.0 InnoDB<br/>21 Tables)]
```

### Architectural Principles
1. **Single Source of Truth on the Server**: All money, date, status transition, and eligibility math executes inside `backend/src/calculations/` and `backend/src/services/`. Neither Next.js (`web/`) nor Flutter (`app/`) computes premiums, bonuses, surrender values, loan interest, or claim payouts.
2. **Strict Layer Separation**:
   - **Routes (`routes/*.js`)**: URL matching, `requireAuth`, `requireRole(...)`, `validate(zodSchema)`, and rate-limiting.
   - **Controllers (`controllers/*.js`)**: Extract `req.body` / `req.params` / `req.query`, call one service method, and send the standard `{ success, data, message }` envelope. Zero SQL or business logic.
   - **Services (`services/*.js`)**: Own database transactions (`withTransaction`), row locks (`SELECT ... FOR UPDATE`), role scoping (`scopeService`), status transitions (`statusService`), and audit logging (`auditService`).
   - **Calculations (`calculations/*.js`)**: Pure deterministic ES modules with **zero database imports**, making unit testing (`node:test`) instant and ensuring Web, Mobile, and Batch Jobs produce identical numbers.
3. **Time Machine (`settingsService.getBusinessDate()`)**: All business logic reads `settings.businessDate` instead of the OS clock (`new Date()`), allowing Admins in `DEMO_MODE=true` to advance the business date and trigger `dailyJob` to demonstrate grace, lapse, loan accrual, foreclosure, and maturity in seconds. (Session/JWT expiry still uses the real wall clock.)

---

## 2. Technology Stack & Every Dependency (Why Each Is Used)

### 2.1 Backend (`backend/package.json`)
| Package | Version | Why We Use It |
|---|---|---|
| `express` | `^5.3.0` | Express 5 HTTP router with native async error forwarding and clean middleware composition. |
| `mysql2` | `^3.27.0` | High-performance MySQL 8 driver with `mysql2/promise`, connection pooling, `dateStrings: true`, and parameterised `?` prepared-style bindings — **no ORM** so every lock (`FOR UPDATE`), generated column, and query is explicit. |
| `decimal.js` | `^10.4.3` | Arbitrary-precision decimal arithmetic (`ROUND_HALF_UP`) so IEEE-754 floating-point errors (`0.1 + 0.2 !== 0.3`) never corrupt rupee/paisa calculations. |
| `zod` | `^4.6.7` | Declarative request schema validation in `validateMiddleware.js`, returning structured `{ error: { code: 'VALIDATION_ERROR', fields: {...} } }` mapped directly to UI inputs. |
| `bcrypt` | `^6.0.0` | Adaptive password hashing (cost factor `12`) resistant to GPU brute-force attacks. |
| `node-cron` | `^4.6.0` | Schedules the automated daily lifecycle job (`5 0 * * *`) inside the Node monolith without external cron infrastructure. |
| `helmet` | `^9.0.0` | Sets defensive HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, etc.). |
| `cors` | `^2.8.6` | Enables cross-origin requests from configured origins (`CORS_ORIGIN`, plus local dev ports `3000` / `5050`) with `credentials: true`. |
| `cookie-parser` | `^1.4.7` | Parses `httpOnly` cookies (`li_session`) on incoming web requests. |
| `express-rate-limit` | `^8.7.6` | Protects public `/api/v1/quotes/public` (30 req/min) from abuse/scraping. |
| `node:crypto` *(built-in)* | Node 22 | Generates HS256 JWT HMAC-SHA256 signatures (`createHmac`, `timingSafeEqual`) and SHA-256 hashes with **zero external JWT packages**. |
| `node:test` + `supertest` | built-in / `^7.3.2` | Zero-overhead unit & HTTP integration testing (`33/33` passing). |

### 2.2 Web Frontend (`web/package.json`)
| Package | Version | Why We Use It |
|---|---|---|
| `next` | `^16.0.0` | Next.js 16 App Router with route groups `(public)`, `(auth)`, `(portal)` and `rewrites()` in `next.config.js` so `/api/v1/*` is same-origin with the browser. |
| `react` / `react-dom` | `^19.0.0` | Modern React client/server component model. |
| `tailwindcss` + `@tailwindcss/postcss` | `^4.0.0` | Tailwind CSS v4 utility styling powering the **Rounded Neubrutalism** design system (`3px` ink borders, `6px 6px 0` hard shadows, zero sharp corners). |
| `@tanstack/react-query` | `^5.0.0` | Server-state caching, loading/error/refetch states, and automatic invalidation after mutations. |
| `react-hook-form` + `@hookform/resolvers` + `zod` | `^7.54` / `^4.0` / `^3.24` | Client form state and validation aligned with backend Zod schemas. |
| `recharts` | `^2.15.0` | Responsive bar charts for Admin financial snapshots and Maturity year-by-year bonus projections. |
| `lucide-react` | `^0.475.0` | Consistent icon set matching `lucide_icons_flutter` on mobile. |
| `motion` | `^12.0.0` | Smooth reduced-motion-safe transitions for modals, drawers, tabs, and page enters. |
| `animejs` | `^4.0.0` | Timeline/number animations without blocking form input. |
| `three` + `@react-three/fiber` + `@react-three/drei` | `^0.172` / `^9.0` / `^10.0` | Powers the 3D "Life Line" milestone road on `/` (dynamically imported with `ssr: false`, DPR capped at `1.5`, with WebGL/reduced-motion fallback). |

### 2.3 Mobile App (`app/pubspec.yaml`)
| Package | Version | Why We Use It |
|---|---|---|
| `flutter_riverpod` | `^3.5.0` | Reactive state & provider dependency injection across auth, policies, payments, and claims. |
| `go_router` | `^18.2.1` | Declarative routing with role-based redirect guards (only `AGENT` and `CUSTOMER` can sign in; staff are directed to the web portal). |
| `dio` | `^5.11.1` | HTTP client with request interceptor attaching `Authorization: Bearer <token>` and handling `401` redirects. |
| `flutter_secure_storage` | `^11.2.0` | Encrypted Keychain/Keystore storage for the mobile JWT access token. |
| `fl_chart`, `google_fonts`, `flutter_animate`, `intl`, `lucide_icons_flutter`, `url_launcher` | latest | Parity with the web Rounded Neubrutalism theme, `en-IN` currency formatting, charts, and Agent call/SMS follow-up actions. |

---

## 3. Complete File-by-File Code Analysis

### 3.1 Backend (`backend/`)
- **Entry & Config**:
  - `src/app.js`: Configures `helmet`, multi-origin `cors`, `express.json({ limit: '1mb' })`, `cookieParser`, mounts `/api/v1` (`routes/index.js`), and attaches `notFound` + `errorHandler`.
  - `src/server.js`: Starts HTTP server on `PORT` (default `4000`) and schedules `startDailyCron()`.
  - `src/config/env.js`: Custom `.env` loader that preserves `#` inside passwords (e.g. `Shreshta2712#`), strips surrounding quotes, and exports `env` (`port`, `demoMode`, `corsOrigin`, `db`, `cookieName`, `jwtSecret`, `jwtExpiresInSeconds`, `seedPassword`).
  - `src/config/db.js`: Exports `pool` (`mysql.createPool` with `dateStrings: true`, `decimalNumbers: true`, `allowPublicKeyRetrieval: true`) and `withTransaction(fn)` (`BEGIN` → `fn(conn)` → `COMMIT` / `ROLLBACK`).
- **Utilities & Middleware**:
  - `src/utils/jwt.js`: `signJwt(payload, secret, expiresInSeconds)` and `verifyJwt(token, secret)` implementing HS256 JWTs with `crypto.timingSafeEqual`.
  - `src/utils/response.js`: `AppError`, `ok()`, `fail()`, `parsePagination()`, `formatCode(prefix, id)` (`PR000001`, `LI000001`, `RC000001`, `CL000001`).
  - `src/middleware/authMiddleware.js`: `extractToken(req)` (prefers `Authorization: Bearer` for per-tab isolation, falls back to `li_session` cookie) + `requireAuth` (verifies HS256 JWT statelessly, with `sessions` fallback for legacy tests).
  - `src/middleware/roleMiddleware.js`: `requireRole(...allowedRoles)` returning `403 FORBIDDEN`.
  - `src/middleware/validateMiddleware.js`: `validate(schema, source)` mapping Zod errors to `400 VALIDATION_ERROR`.
  - `src/middleware/errorMiddleware.js`: Converts `AppError` and `ER_DUP_ENTRY` (`409`) into uniform JSON errors without leaking stack traces.
- **Core Shared Services**:
  - `src/services/auditService.js`: Appends every mutation to `auditLogs`.
  - `src/services/settingsService.js`: Reads/writes JSON settings (`businessDate`, `quoteDefaults`), safely handling `mysql2`'s auto-parsed JSON values.
  - `src/services/statusService.js`: **Single gatekeeper** for updating `policies.status`; validates `ALLOWED_MOVES`, writes `policyStatusHistory`, and logs audit.
  - `src/services/scopeService.js`: Generates SQL `WHERE` clauses (`policyScope`, `proposalScope`, `proposerScope`) enforcing FR-24 data isolation.
- **Domain Modules (`routes/` + `controllers/` + `services/`)**:
  - **Part 1 (Member 1)**: `auth` (login with 5-attempt/15-min lockout, logout, me, changePassword), `accessRequest` (public request, admin approve/reject), `user` (CRUD, unlock, customer-proposer mobile linking), `plan` (CRUD, non-overlapping age-band rates), `quote` (public rate-limited & authenticated), `proposal` (4-step creation with nominees, UW approve/decline, CA first receipt, idempotent UW issue), `policy` (scoped reads, schedule, receipts), `proposer`, `system` (Time Machine `businessDate` + `runDailyJob`).
  - **Part 2 (Member 2)**: `installment` (due list with `daysOverdue` & `lapseRisk`), `receipt` (whole-instalment allocation & non-destructive negative `REVERSAL`), `revival` (quote with 9% interest & 180-day health declaration, UW decision, CA recalculated payment), `maturity` (year-by-year on-time bonus & 5% terminal bonus), `claim` (document checklist, `stateAtDeath` as of `dateOfDeath`, early-claim 20-char review guard, suicide 80% rule, deceased nominee blocking, loan deduction & `splitPayout`).
  - **Part 3 (Member 3)**: `timeline`, `surrender` (GSV vs SSV, loan offset), `loan` (80% max loan, 10% p.a. simple interest, interest-first repayment), `dashboard` & `report` (shared query functions for NFR-3 consistency + formula-safe CSV export).
- **Jobs (`src/jobs/`)**:
  - `dailyJob.js` runs `lapseJob.js` → `maturityJob.js` → `foreclosureJob.js` in sequence; every job locks rows `FOR UPDATE` and is idempotent.
- **Calculations (`src/calculations/`)**:
  - `money.js`, `quoteCalculation.js`, `nomineeRules.js`, `scheduleCalculation.js`, `paymentRules.js`, `statusRules.js`, `revivalCalculation.js`, `benefitCalculation.js`, `claimCalculation.js`, `surrenderCalculation.js`, `loanCalculation.js`.

### 3.2 Web Frontend (`web/src/`)
- `next.config.js`: Rewrites `/api/v1/:path*` to `API_ORIGIN` (`http://127.0.0.1:4000`), avoiding CORS cookie issues in the browser.
- `src/lib/apiClient.js`: `apiFetch` attaches per-tab `sessionStorage` `Bearer` JWT (`li_tab_token`), sends `credentials: 'include'`, clears token & redirects on `401`, and throws typed `ApiError`.
- `src/lib/format.js`: `formatINR` (`en-IN`), `formatDate`, `maskPan`, `STATUS_COLORS`, `ROLE_HOME`.
- `src/config/navigation.js`: Role-specific sidebar/bottom-nav items and `policyTabs(policyId, role)`.
- `src/components/ui/`: Full 28-component Rounded Neubrutalism UI kit (`DataTable`, `Breakdown`, `Timeline`, `Stepper`, `Modal`, `ConfirmDialog`, `StatCard`, `StatusChip`, etc.).
- `src/app/`: Route groups `(public)/` (8-section 3D landing page), `(auth)/` (`/login`, `/register`), and `(portal)/` (role-guarded shell + all 37 portal routes).

### 3.3 Mobile App (`app/lib/`)
- Feature-first layout (`features/{auth,claims,home,landing,payments,policies,proposals,quote}`) + `core/{config,network,router,theme,utils}` + `shared/widgets/nb_*`.
- `core/network/api_client.dart` + `token_storage.dart` store the JWT in `flutter_secure_storage` and attach `Authorization: Bearer <token>`.

---

## 4. Data Handling, Precision, Concurrency & DB Invariants

1. **Parameterised SQL Only (`?`)**: Every query in `services/*.js` passes parameters as bound arrays (`pool.query(sql, params)`), eliminating SQL injection.
2. **Transactions & Row Locking**: All financial and status mutations run inside `withTransaction(conn)` and lock target rows with `SELECT ... FOR UPDATE`, preventing double-issue, double-payment, or double-reversal under concurrent clicks.
3. **Database-Level Constraints (`backend/db/schema.sql`)**:
   - `policies.proposalId UNIQUE` prevents issuing two policies for one proposal.
   - `receipts.reversesReceiptId UNIQUE` prevents reversing the same receipt twice.
   - Generated `STORED UNIQUE` columns (`openPolicyId` / `openFlag`) on `revivalRequests`, `loans`, `surrenderRequests`, and `deathClaims` enforce at most **one** open request/loan/claim per policy at the storage engine level.
4. **Precision**: `DECIMAL(14,2)` in MySQL + `decimal.js` (`ROUND_HALF_UP`) in Node + `dateStrings: true` so dates never shift across timezones.
5. **Audit Trail**: Every write inserts a JSON event into `auditLogs`, and money/status rows are never deleted.

---

## 5. Access Tokens (Stateless JWT), Multi-Tab Isolation, RBAC & Scoping

### 5.1 How Access Tokens Work
1. **Issuance (`POST /api/v1/auth/login`)**:
   - Password is verified with `bcrypt.compare` (cost 12). Five failed attempts lock the user for 15 minutes.
   - `signJwt({ sub: user.id, id, fullName, email, mobile, role }, env.jwtSecret, env.jwtExpiresInSeconds)` creates a 3-part HS256 JWT (`header.payload.signature`) with `iat` and `exp` (default 30 minutes / `1800s`).
2. **Where Tokens Are Stored & Sent**:
   - **Web Browser (Per-Tab Isolation)**:
     - Login sets both an `httpOnly`, `sameSite: 'lax'` cookie (`li_session`) **and** returns `data.token` in JSON.
     - `login/page.js` saves `data.token` into `window.sessionStorage` (`li_tab_token`). Because `sessionStorage` is isolated per browser tab, logging in as `Cashier` in Tab 1 and `Admin` in Tab 2 **never overwrites Tab 1's active role**.
     - `apiFetch` attaches `Authorization: Bearer <li_tab_token>` on every request.
   - **Flutter Mobile**: Saves `data.token` in `flutter_secure_storage` and sends `Authorization: Bearer <token>`.
3. **Verification (`authMiddleware.js`)**:
   - `extractToken(req)` checks `Authorization: Bearer <token>` **first**, then falls back to `req.cookies[env.cookieName]`.
   - `verifyJwt()` checks the `HMAC-SHA256` signature using `crypto.timingSafeEqual` and validates `exp > now`. Any tampering or expiration returns `401 UNAUTHORIZED`.

### 5.2 Authorization & Data Scoping
- **RBAC (`roleMiddleware.js`)**: Every route specifies `requireRole(...)`. A Cashier attempting `PATCH /loans/:id/decision` receives `403 FORBIDDEN`.
- **Row-Level Scoping (`scopeService.js`)**:
  - `AGENT`: restricted to `agentId = user.id`.
  - `CUSTOMER`: restricted to proposers with `userId = user.id`.
  - Staff (`ADMIN`, `UNDERWRITER`, `CASHIER`, `CLAIMS_OFFICER`): unscoped within their allowed endpoints.
  - Out-of-scope record IDs return **`404`** so users cannot probe/enumerate other customers' policy IDs.

---

## 6. End-to-End Business Flows

```mermaid
stateDiagram-v2
  [*] --> IN_FORCE: Proposal Approved → First Receipt → Idempotent Issue
  IN_FORCE --> LAPSED: Past Grace (< 3 yrs paid)
  IN_FORCE --> PAID_UP: Past Grace (≥ 3 yrs paid)
  LAPSED --> IN_FORCE: Revival Quote → UW Approve → CA Payment
  IN_FORCE --> SURRENDERED: Surrender Approved (max(GSV,SSV) - Loan)
  PAID_UP --> SURRENDERED: Surrender Approved
  IN_FORCE --> FORECLOSED: Loan + Interest ≥ Surrender Value
  IN_FORCE --> MATURED: Maturity Date Reached (Bonus + Terminal - Loan)
  IN_FORCE --> DEATHCLAIMED: Death Claim Approved (Loan Deducted + Nominee Split)
  PAID_UP --> DEATHCLAIMED: Death Claim Approved
  LAPSED --> DEATHCLAIMED: Died Within Grace (Unpaid Instalment Deducted)
```

1. **Intake & Issue (Part 1)**: Quote (`BR-01–04`) → 4-step Proposal with 1–3 nominees totaling 100% (`BR-05`) → Underwriter Approval → Cashier `FIRST_PREMIUM` Receipt → Idempotent Issue (`buildSchedule` + `IN_FORCE` + `policyStatusHistory`).
2. **Collection & Reversal (Part 2)**: Due List (`daysOverdue`, `lapseRisk`) → Whole-instalment `RENEWAL` allocation oldest-first (`BR-07`, max 12 months ahead) → Non-destructive negative `REVERSAL` receipt reopening instalments.
3. **Lapse & Revival (Part 2)**: `lapseJob` moves overdue policies past grace to `LAPSED` (< 3 yrs) or `PAID_UP` (≥ 3 yrs) → Revival quote (9% p.a. simple interest, >180d health declaration) → UW decision → CA recalculated payment → `IN_FORCE`.
4. **Loans, Surrender & Foreclosure (Part 3)**: `IN_FORCE` endowment with ≥ 3 yrs paid → Loan up to 80% of surrender value at 10% p.a. simple interest (interest-first repayment) or Surrender (`max(GSV, SSV) - loan`) → `foreclosureJob` forecloses if `loanTotal >= surrenderValue`.
5. **Maturity & Death Claims (Part 2)**: `maturityJob` pays `sumAssured + onTimeYearsBonus + 5% terminalBonus - loan` → Death Claim evaluates `stateAtDeath` as of `dateOfDeath`, enforces early-claim 20-char investigation & suicide 80% rules, blocks if all nominees deceased, deducts live loan, and splits payout across surviving nominees.
6. **Reporting & Consistency (Part 3)**: `dashboardService` and `reportService` share identical query logic so dashboard KPIs always equal report totals, with formula-injection-safe CSV export (`= + - @` prefixed with `'`).
