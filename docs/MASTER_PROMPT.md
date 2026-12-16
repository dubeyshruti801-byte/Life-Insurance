# MASTER BUILD PROMPT: Life Insurance (Web + Mobile)

One file, three members. Everyone uses this same file. You only change the member number.

## 0. How to start (humans read this)

Put the starter kit in the repo root. Keep the BRD at `docs/BRD.pdf`. Use **Planning mode** and approve the plan before code is written.

| Who | When | Type this in Antigravity |
|---|---|---|
| Member 1 | First, alone, on `main` | `Read @docs/MASTER_PROMPT.md fully. I am MEMBER 1. Execute PHASE 0 only.` |
| Member 1 | After Phase 0 is pushed | `Read @docs/MASTER_PROMPT.md fully. I am MEMBER 1. Execute PART 1 on branch feature/setupIssue.` |
| Member 2 | After Phase 0 is pushed | `Read @docs/MASTER_PROMPT.md fully. I am MEMBER 2. Execute PART 2 on branch feature/premiumClaims.` |
| Member 3 | After Phase 0 is pushed (app/ work may start earlier) | `Read @docs/MASTER_PROMPT.md fully. I am MEMBER 3. Execute PART 3 on branch feature/mobileApis.` |

---

## 1. Agent instructions (applies to every member)

You are a senior full-stack and Flutter engineer on a 3-person team competing in a national hackathon. Build only the part for your member number, plus read everything else so your code fits theirs.

Order of truth when sources disagree: `docs/BRD.pdf` → section 2 decisions → `backend/db/schema.sql` → section 6 API contract → the rest of this file.

Hard rules:
1. Edit only files your member owns (section 5). If a shared file needs a change, write the request in `docs/changeRequests.md` and tell your human. Do not edit it.
2. No fake data in finished screens. Every screen calls the real API. Mocks are allowed only behind `USE_MOCKS` in the Flutter app.
3. All money, date and status logic lives in `backend/src/calculations/` and services. Web and app never calculate premiums or benefits.
4. Do not rename tables, columns, routes or response fields. Do not add dependencies.
5. Every screen has loading, empty, error and success states, and works at 360px, 768px and 1440px.
6. Build all **Must** requirements first, then **Should** (FR-16, FR-25), then extras.
7. After each FR: run tests, open the screen in the browser or emulator, fix errors, commit. Never claim something works without running it.
8. Plain JavaScript (ES modules) for backend and web. No TypeScript.
9. Never commit `.env`. Never push feature work directly to `main`.

---

## 2. Problem analysis

A life insurer runs policies for 10 to 30 years. Manual work causes wrong premiums, missed instalments, inconsistent lapse and revival, and payouts that ignore loans and nominees. The product is a **policy lifecycle system**: Quote → Proposal → Approval → First receipt → Issue + schedule → Collection → Grace → Lapsed or Paid-up → Revival → Loan or Surrender → Maturity or Death claim → Payout.

What judges will test: exact numbers (AC-1 to AC-11), allowed status moves only, role checks on the server, audit trail, and the same result on web and mobile.

### 2.1 Gaps in the BRD and the team's default decisions
Tell your human about these. Confirm with the reviewer; until then build the default.

| # | Gap | Default decision |
|---|---|---|
| G1 | BRD says there is no self-registration, but the team wants a Register page | `/register` sends an **access request**. No account exists until Admin creates it |
| G2 | "Lapsed within grace" is impossible: a policy lapses only after grace | Death claims use the state **as of the date of death** (IN_GRACE deducts the unpaid instalment) |
| G3 | A nominee registers claims (FR-20) but has no role or login | AGENT (own customers) and CLAIMS_OFFICER register on the nominee's behalf |
| G4 | No status move for a PAID_UP policy reaching maturity | Status stays PAID_UP; show the value; raise with reviewer |
| G5 | Only IN_FORCE can become FORECLOSED | Loans are allowed on IN_FORCE only. A loan on a policy that later turns PAID_UP is deducted from payouts, not foreclosed |
| G6 | Term plans: surrender and loan value not defined | Term plans have no surrender, loan or maturity value |
| G7 | Only one age-band rate is given | Seed 18–25: 4.00, 26–35: 4.50, 36–45: 5.75, 46–55: 7.50. These are invented demo settings |
| G8 | "Age" not defined | Completed years on the business date |
| G9 | Revival interest is added, but BR-07 allows whole instalments only | Revival is a separate receipt type, only after approval |
| G10 | Reversing the first premium of an issued policy | Instalment reopens; the policy stays and lapses after grace if unpaid |
| G11 | Every nominee deceased | Approval is blocked and flagged for manual review |
| G12 | Suicide 80% rule: does revival restart the 12 months? | No. Count from commencement |

---

## 3. Technology

| Layer | Choice |
|---|---|
| API | Node.js (current LTS), Express 5, mysql2 (parameterised SQL, no ORM), zod, bcrypt, decimal.js, node-cron, helmet, cors, cookie-parser, express-rate-limit |
| Database | MySQL 8.4 LTS or newer, InnoDB, utf8mb4 |
| Web | Next.js 16 latest patched release (include the 15 Dec 2026 security release), React, App Router, Tailwind CSS v4, TanStack Query, react-hook-form, zod, recharts, lucide-react |
| Motion and 3D | `motion` (the new name of Framer Motion, import from `motion/react`), `animejs` v4 (`import { animate, stagger } from 'animejs'`), `three`, `@react-three/fiber`, `@react-three/drei` |
| App | Flutter latest stable, Dart, flutter_riverpod 3, go_router, dio, flutter_secure_storage, google_fonts, flutter_animate, fl_chart, intl, lucide_icons_flutter |
| Tests | `node:test` + supertest, Flutter widget tests |

Resolve latest compatible versions with `npm install` and `flutter pub add`, then commit the lock files. Check current docs before using an API you are unsure of.

---

## 4. Architecture

### 4.1 System
```mermaid
flowchart LR
  W[Next.js web: 6 roles] -->|/api/v1, httpOnly cookie| API
  M[Flutter app: customer and agent] -->|/api/v1, Bearer token| API
  subgraph API[Express monolith]
    R[routes] --> MW[auth, role, validate] --> C[controllers] --> S[services]
    S --> K[calculations: pure functions]
    J[daily job] --> S
  end
  S --> DB[(MySQL)]
```

### 4.2 Backend layers
`route` (path + middleware) → `controller` (read request, call service, send response) → `service` (transaction, rules, SQL, audit) → `calculations` (no database). Controllers hold no business logic.

### 4.3 Database
```mermaid
erDiagram
  users ||--o{ sessions : has
  plans ||--o{ planRates : has
  proposers ||--o{ proposals : makes
  proposals ||--o{ nominees : lists
  proposals ||--o| policies : becomes
  policies ||--o{ installments : schedules
  policies ||--o{ receipts : paidBy
  receipts ||--o{ receiptAllocations : covers
  policies ||--o{ policyStatusHistory : records
  policies ||--o{ revivalRequests : has
  policies ||--o{ loans : has
  loans ||--o{ loanTransactions : has
  policies ||--o{ surrenderRequests : has
  policies ||--o{ deathClaims : has
  policies ||--o{ payouts : pays
```
`backend/db/schema.sql` is final. It already enforces one policy per proposal, one open loan, one open claim and one reversal per receipt.

### 4.4 Policy status
```mermaid
stateDiagram-v2
  [*] --> IN_FORCE: issued
  IN_FORCE --> LAPSED: unpaid after grace, under 3 years
  IN_FORCE --> PAID_UP: unpaid after grace, 3+ years
  LAPSED --> IN_FORCE: revival approved and paid
  IN_FORCE --> SURRENDERED
  PAID_UP --> SURRENDERED
  IN_FORCE --> FORECLOSED: loan reaches surrender value
  IN_FORCE --> MATURED
  IN_FORCE --> DEATHCLAIMED
  PAID_UP --> DEATHCLAIMED
  LAPSED --> DEATHCLAIMED: died within grace
```
Only `statusService.changeStatus(conn, policyId, toStatus, reason, userId)` may update `policies.status`. It checks `ALLOWED_MOVES`, writes history and audit.

### 4.5 Critical flow: issue a policy
```mermaid
sequenceDiagram
  Agent->>API: POST /proposals
  Underwriter->>API: PATCH /proposals/:id/decision
  Cashier->>API: POST /proposals/:id/firstReceipt
  Underwriter->>API: POST /proposals/:id/issue
  API->>MySQL: BEGIN, lock proposal FOR UPDATE
  API->>MySQL: if policy exists, return it (idempotent)
  API->>MySQL: insert policy, full schedule, mark instalment 1 paid, history, audit
  API->>MySQL: COMMIT
```

### 4.6 Daily job (also run on demand)
`lapseJob` (Member 2) → `maturityJob` (Member 2) → `foreclosureJob` (Member 3). Each is safe to run twice.

### 4.7 Time machine (winning demo feature)
`settingsService.getBusinessDate()` is the only source of "today" for business logic. Admin can move it forward when `DEMO_MODE=true`, then run the daily job, so judges watch a policy lapse, accrue loan interest or mature in seconds. Session timeouts use the real clock.

---

## 5. Repository and ownership

```
life-insurance/
  AGENTS.md
  docs/            MASTER_PROMPT.md  BRD.pdf  changeRequests.md
  backend/
    db/            schema.sql  seed.js
    src/
      app.js  server.js
      config/      env.js  db.js
      middleware/  authMiddleware.js  roleMiddleware.js  validateMiddleware.js  errorMiddleware.js
      routes/      index.js  authRoutes.js  ...
      controllers/ authController.js  ...
      services/    statusService.js  auditService.js  settingsService.js  scopeService.js  ...
      calculations/
      jobs/        dailyJob.js  lapseJob.js  maturityJob.js  foreclosureJob.js
      utils/
    tests/
  web/src/         app/  components/ui/  components/<feature>/  lib/  config/navigation.js
  app/lib/         core/  shared/widgets/  features/<feature>/  mocks/
```
File and folder names are camelCase (Next.js special files and Dart files follow their own conventions: Dart uses snake_case).

| Owner | Backend (routes + controller + service of the same name) | Web | Other |
|---|---|---|---|
| Phase 0 (Member 1 maintains) | app, server, config, middleware, routes/index, status/audit/settings/scope services, money.js, dailyJob | components/ui, lib, navigation, layouts | schema, seed, AGENTS.md |
| Member 1 | auth, accessRequest, user, plan, quote, proposal, policy, system | landing, login, register, admin, underwriter and agent homes, plans, users, quote, proposals, policy overview/schedule/receipts, dashboard, reports | calculations: quote, nominee, schedule |
| Member 2 | installment, receipt, revival, maturity, claim; jobs: lapse, maturity | cashier, claimsOfficer and customer homes, due list, receipts, revivals, claims, timeline, maturity, surrender, loan screens | calculations: payment, status, revival, benefit, claim |
| Member 3 | timeline, surrender, loan, dashboard, report; job: foreclosure | none | all of `app/`; calculations: surrender, loan |

The calculation files in the starter kit are finished and tested. Copy them unchanged. "Owner" means that member maintains and explains them.

---

## 6. Backend standards and API contract

### 6.1 Standards
- Success: `{ "success": true, "data": ..., "message": "" }`. Error: `{ "success": false, "error": { "code", "message", "fields": {} } }`.
- Status codes: 400 validation, 401 not signed in, 403 wrong role or not your record, 404, 409 conflict, 422 business rule refused (message states the reason).
- Lists: `?page&limit&search` → `{ items, total, page, limit }`.
- Field names equal column names. Dates are `YYYY-MM-DD` (`dateStrings: true`). Money is a JSON number with 2 decimals.
- Money writes use a transaction and `SELECT ... FOR UPDATE`. Records about money or status are never deleted.
- Every write calls `auditService.log(conn, userId, action, entityType, entityId, details)`.
- Auth: random 32-byte token, only its SHA-256 stored in `sessions`; 30 minutes of inactivity ends it; 5 wrong passwords lock for 15 minutes; bcrypt cost 12.
- Scope (FR-24): `scopeService.policyScope(user)` returns the SQL condition: AGENT sees `agentId = user.id`, CUSTOMER sees proposers with `userId = user.id`, staff see all. **Every** read and write by id uses it. Another user's record returns 404.
- Numbers: `proposalNumber PR000001`, `policyNumber LI000001`, `receiptNumber RC000001`, `claimNumber CL000001` (built from the row id inside the transaction).

### 6.2 Endpoints (prefix `/api/v1`)
Roles: AD admin, UW underwriter, CA cashier, CO claims officer, AG agent, CU customer. "own" means scoped.

| Method and path | Roles | Owner |
|---|---|---|
| POST /auth/login · POST /auth/logout · GET /auth/me · POST /auth/changePassword | public / any | 1 |
| POST /accessRequests · GET /accessRequests · PATCH /accessRequests/:id | public / AD / AD | 1 |
| GET, POST /users · PATCH /users/:id · PATCH /users/:id/unlock | AD | 1 |
| GET /plans · GET /plans/:id · GET /plans/public | any / any / public | 1 |
| POST /plans · PUT /plans/:id · PUT /plans/:id/rates · PATCH /plans/:id/status | AD | 1 |
| POST /quotes · POST /quotes/public (stores nothing, rate limited) | any / public | 1 |
| POST /proposals · GET /proposals · GET /proposals/:id | create AG, UW · read AD, UW, CA, AG own | 1 |
| PATCH /proposals/:id/decision | UW | 1 |
| POST /proposals/:id/firstReceipt | CA | 1 |
| POST /proposals/:id/issue | UW | 1 |
| GET /policies · /policies/:id · /policies/:id/schedule · /policies/:id/receipts | staff, AG own, CU own | 1 |
| GET /proposers (customer list) · GET /users/agents (filter options) | staff, AG own · staff | 1 |
| GET, PUT /system/businessDate · POST /system/runDailyJob | AD | 1 |
| GET /installments?from&to&status&planId&mode&agentId | AD, CA, UW, AG own, CU own | 2 |
| POST /receipts · GET /receipts · GET /receipts/:id | record CA, AG own · read scoped | 2 |
| POST /receipts/:id/reverse | CA | 2 |
| GET /revivals/quote/:policyId · POST /revivals · GET /revivals | scoped, request AG, CU | 2 |
| PATCH /revivals/:id/decision · POST /revivals/:id/payment | UW · CA | 2 |
| GET /maturity/:policyId?asOnDate | scoped | 2 |
| GET /claims/documents · POST /claims · GET /claims · GET /claims/:id | register AG own, CO · read CO, AD, AG own | 2 |
| PATCH /claims/:id/decision · PATCH /claims/nominees/:nomineeId (mark deceased) | CO | 2 |
| GET /timeline/:policyId | scoped | 3 |
| GET /surrenders/value/:policyId · POST /surrenders · GET /surrenders | scoped, request AG, CU | 3 |
| PATCH /surrenders/:id/decision | CO | 3 |
| GET /loans/eligibility/:policyId · POST /loans · GET /loans · GET /loans/:id | scoped, request CU | 3 |
| PATCH /loans/:id/decision · POST /loans/:id/repayments | CO · CU own, CA | 3 |
| GET /dashboard?month=YYYY-MM · GET /dashboard/summary | AD, UW, CA, CO · AG own | 3 |
| GET /reports/:type?from&to&planId&agentId · GET /reports/:type/export (CSV) | AD, UW, CA, CO, AG own | 3 |

Report types: `premiumDue`, `collection`, `lapsedRevived`, `loanLedger`, `claimsPaid`.

### 6.3 Response shapes used across members
- quote: exactly what `calculateQuote()` returns.
- policy detail: policy columns + `{ plan:{name,planType}, proposer:{...}, nominees:[], nextDue:{dueDate,amount}|null, overdueCount, yearsPaid }`
- installment item: `{ id, policyId, policyNumber, proposerName, planName, paymentMode, agentName, dueDate, amount, status, daysOverdue, lapseRisk }` with lapseRisk `NONE | IN_GRACE | PAST_GRACE`
- revival quote: what `calculateRevival()` returns.
- maturity: `{ asOnDate, sumAssured, years:[{year, paidOnTime, bonus}], totalBonus, terminalBonus, total }`
- surrender value: what `surrenderValue()` returns + `{ loanOutstanding, netPayable }`
- loan eligibility: `{ eligible, reason, surrenderValue, maxLoan, openLoanId }`
- loan detail: loan columns + `{ totalOutstanding, transactions:[] }`
- claim detail: claim columns + `{ policyNumber, loanOutstanding, payoutPreview:[{nomineeId,payeeName,sharePercent,amount}] }`
- timeline: `{ items:[{fromStatus,toStatus,reason,businessDate,changedAt,userName}] }`
- dashboard: `{ month, policiesIssued, premiumCollected, installmentsOverdue, policiesLapsed, openClaims, loanOutstanding }`
- report: `{ columns:[{key,label,type}], rows:[], totals:{} }` (type `text | money | date | number`), so one table component renders every report.

---

## 7. Design system: rounded neubrutalism (web and app identical)

| Token | Value | Use |
|---|---|---|
| ink | #000000 | borders, text, hard shadows |
| paper | #EEF3FF | page background |
| surface | #FFFFFF | cards |
| cobalt | #2B4EFF | primary action (white text) |
| marigold | #FFC229 | highlight, pending |
| mint | #2EE6A6 | success, in force |
| coral | #FF5C5C | danger, lapsed |
| lilac | #BBA6FF | information, paid-up |

- Border 3px ink on every card, input, button, chip, table wrapper, nav and modal. Shadow `6px 6px 0 ink`, never blurred.
- Radius: cards 24px, buttons and inputs 16px, chips and avatars pill. No sharp corner anywhere.
- Press feel: hover moves -2px,-2px with an 8px shadow; active moves 4px,4px with a 2px shadow.
- Fonts: Bricolage Grotesque (headings, big numbers), Figtree (body). Money uses tabular numbers and Indian grouping (`en-IN`: ₹10,00,000.00).
- Status chip colours: IN_FORCE mint, LAPSED coral, PAID_UP lilac, PENDING/REQUESTED marigold, SURRENDERED/FORECLOSED/MATURED/DEATHCLAIMED white. Always show the word, not colour alone.
- Icons: lucide on both platforms.
- Motion: page enter, modal, drawer, dropdown and tab indicator with `motion`; count-up numbers, staggered list rows and timeline line drawing with anime.js; `flutter_animate` in the app. 150–350ms. Respect reduced motion. Motion never delays a form.
- **Show your working** (extra that judges love): every calculated amount has an expandable breakdown listing the BR number and each step from the API.
- Copy: sentence case, buttons say what happens ("Record payment", "Approve claim"). Errors say what went wrong and how to fix it.

### 7.1 Component kit (built in Phase 0 in `web/src/components/ui`)
button, card, statCard, textField, moneyField, dateField, select, dropdownMenu, radioGroup, toggle, textArea, dataTable (search, filters, sort, pagination, totals row, export, card layout under 640px), modal, drawer, confirmDialog, tabs, accordion, statusChip, toast, stepper, timeline, breakdown, emptyState, skeleton, navbar, sidebar, bottomNav, scrollToTop.

### 7.2 Responsive layout
Desktop ≥1024px: sidebar + top navbar (role name, business date, profile dropdown). Tablet: collapsible drawer. Phone: top bar + bottom navigation (4 items + "More" sheet), single column, 48px touch targets, sticky primary button, numeric keyboards for numbers, safe-area padding, no horizontal page scroll.

---

## 8. Web architecture

- Route groups: `(public)`, `(auth)`, `(portal)`. The portal layout calls `/auth/me`, guards by role and builds the menu from `config/navigation.js`.
- `next.config.js` rewrites `/api/v1/*` to the Express server, so the cookie is same-origin.
- `lib/apiClient.js` (fetch wrapper, handles 401 → login), one TanStack Query hook file per feature, zod schemas mirroring server validation.
- Server validation is the authority; show `error.fields` under the matching input.
- Policy pages use separate segments under `/policies/[id]/`: `overview, schedule, receipts` (Member 1), `revival, maturity, claim, timeline, surrender, loan` (Member 2). Phase 0 creates the tab layout.

## 9. App architecture

- Feature-first: `features/<name>/{data, providers, screens, widgets}`. dio interceptor adds the Bearer token and handles 401.
- go_router with a role redirect. Only AGENT and CUSTOMER sign in; staff see "Please use the web portal".
- `--dart-define=API_URL=...` (Android emulator: `http://10.0.2.2:4000/api/v1`) and `--dart-define=USE_MOCKS=true` with JSON fixtures that match section 6.3.
- `core/theme` copies section 7 exactly. Build `NbCard, NbButton, NbTextField, NbDateField, NbMoneyField, NbSelect, NbChip, NbStatCard, NbBottomNav, NbDrawer, NbSheet, NbTimeline, NbBreakdown, NbEmpty, NbSkeleton, NbReportList`.
- Pull to refresh, infinite scroll, keyboard-safe forms, offline message, secure token storage, call and SMS buttons for agent follow-up (url_launcher may be added), share receipt as text.

---

# PHASE 0: Foundation (Member 1, on `main`)

Goal: after this, three people can work without touching the same file.

1. Create the structure in section 5. Copy the starter `schema.sql`, `calculations/`, tests and `AGENTS.md` unchanged. Run `npm test`; all 8 calculation tests must pass. Then add the rest of the section 3 packages to `package.json`.
2. Backend: Express app, env, db pool, all middleware, response helpers, `statusService`, `auditService`, `settingsService`, `scopeService`, `dailyJob` + 3 job stubs, `.env.example`.
3. Create **every** route file and controller from 6.2 with the right middleware and a stub returning 501, all mounted in `routes/index.js`. Implement `/auth/login`, `/auth/logout`, `/auth/me` fully so everyone can sign in.
4. Web: install all packages, theme tokens, the full component kit, layouts, `navigation.js` with every menu item, `apiClient`, and a placeholder `page.js` for **every** route in Parts 1 and 2.
5. `seed.js` (uses the calculation functions; dates relative to today): users `admin@ / uw@ / cashier@ / claims@ / agent1@ / agent2@ / customer1@ / customer2@ demo.in` with password from `SEED_PASSWORD`; plans "Secure Endowment" (bonus 45) and "Shield Term" with G7 rates; default settings; these scenarios: (a) new in-force, (b) yearly ₹4,300, commenced 4.5 years ago, 5 instalments paid, (c) inside grace, (d) lapsed under 2 years, (e) paid-up, (f) with an open loan, (g) all paid and maturing in 5 days, (h) pending proposal, (i) approved proposal awaiting first receipt.
6. Verify: schema + seed load, login works for all roles, every route answers. Commit `chore: foundation`, push `main`, tell the team.

---

# PART 1: Member 1 — Setup and issue
FR-01 to FR-10, FR-23, FR-24. Web screens for FR-25 and FR-26. BR-01 to BR-06.

## Backend
Auth with lockout and change password · access requests · user management (creating a CUSTOMER links the proposer with the same mobile) · plans, rates (no overlapping age bands), activate/deactivate · quote · proposals with nominees in one transaction (mobile and PAN unique, proposer 18+) · approve or decline (reason required) · first receipt (amount equals one or more whole instalments) · idempotent issue with full schedule · policy reads with scope · business date and run job.

The dashboard and report screens call Member 3's APIs: build against section 6.3 and show "not available yet" on 501.

## Landing page `/` — 8 sections
Signature idea: one 3D "life line" road (react-three-fiber, chunky toon blocks with black outlines, rounded) with milestones Quote, Proposal, Issue, Premiums, Loan, Maturity. The camera travels along it as the visitor scrolls sections 1–3.
1. Hero: headline, live quote widget (`/quotes/public`) over the 3D scene.
2. How a policy lives: the milestones, synced to the camera.
3. Grace, lapse and revival: an interactive slider of days that changes the status chip.
4. Plans: live cards from `/plans/public`.
5. Your premium, explained: animated breakdown of the BR-02 to BR-04 example.
6. Built for six roles: tabbed cards.
7. Web and mobile: phone and laptop mock frames with real screenshots; security points (lockout, audit, role checks).
8. Questions (accordion), call to action, footer.
Load 3D with `next/dynamic` and `ssr:false`; show a static illustration on reduced motion, no WebGL or weak phones; cap pixel ratio at 1.5; pause off-screen. Sticky navbar with dropdown, scroll progress and scroll-down cue.

## Screens (inputs → outputs)

| Route (roles) | Input fields and validation | Output |
|---|---|---|
| /login | email, password, show-password toggle | role home; "locked for N minutes" message |
| /register (request access) | fullName, email, mobile (10 digits), requestedRole (Agent, Customer), message | confirmation with what happens next |
| /changePassword (all) | current, new (8+ chars, letter and number), confirm | success toast |
| /admin | month picker | 6 FR-25 stat cards, two charts, quick actions |
| /admin/accessRequests | status filter; approve (role, temporary password) or reject | table, request status |
| /admin/users | search, role filter; create: fullName, email, mobile, role, password; activate, unlock | table with lock state |
| /admin/plans, /admin/plans/[id] | code, name, planType, min/max entry age, min/max term, maxMaturityAge, min/max sumAssured, step, bonusRatePer1000, graceDays, graceDaysMonthly, isActive; rate rows minAge, maxAge, ratePer1000 | plan cards, rate table |
| /admin/timeMachine | new business date (forward only), "Run daily job" | counts of lapsed, matured, foreclosed |
| /quote (all) | planId, dateOfBirth, sumAssured, termYears (slider), paymentMode, tobaccoUse | age, base, term adjustment, rebate, tobacco extra, annual, instalment, per year; all refusal reasons |
| /underwriter | — | cards: pending proposals, awaiting first receipt, ready to issue, pending revivals |
| /agent | — | own customers, proposals by status, dues this week, quick quote |
| /proposals | search, status filter | table |
| /proposals/new (AG, UW) | stepper: (1) proposer fullName, dateOfBirth, gender, mobile, email, PAN (`^[A-Z]{5}[0-9]{4}[A-Z]$`), address, occupation, tobaccoUse; (2) plan, sumAssured, term, mode with live quote; (3) 1–3 nominees: fullName, relation, dateOfBirth, sharePercent, appointee name and relation if under 18, live share total; (4) review | proposal number |
| /proposals/[id] | UW: approve, or decline with reason. CA: paymentMethod, amount, referenceNumber (required unless cash). UW: Issue policy | status stepper, breakdown, receipt, policy number |
| /policies | search, status, plan | table (masked PAN) |
| /policies/[id]/overview, schedule, receipts | filters | details, nominees, full schedule, receipts, status chip |
| /dashboard (staff) | month | same figures as the reports, each card links to its report |
| /reports (staff, AG) | type tabs, from, to, plan, agent | filtered table, totals row, Export CSV |

Also write `docs/part1Rules.md`: BR-01 to BR-06 in your own words with worked examples, for the reviewer.

Done when: AC-1, AC-2, AC-3, AC-4 and the role and lockout half of AC-10 pass.

---

# PART 2: Member 2 — Premium, lapse, benefits and claims
FR-11 to FR-15, FR-17, FR-20 to FR-22. Web screens for FR-16, FR-18, FR-19. BR-07 to BR-11, BR-14 to BR-16.

## Backend
- Due list with filters, days overdue and lapse risk.
- Payment: only IN_FORCE; lock the policy; `allocatePayment` oldest first; receipt + allocations. Lapsed policies go through revival.
- Reversal: new negative REVERSAL receipt with reason; reopen its instalments; never edit the original; a reversal cannot be reversed.
- `lapseJob`: for IN_FORCE policies whose oldest unpaid instalment is beyond grace (plan grace by mode): PAID_UP if 3+ full years paid (store paidUpSumAssured) else LAPSED.
- Revival: quote → request (health declaration if over 180 days) → UW decision → CA payment. Recalculate on payment day; amount must match. Then mark instalments paid, IN_FORCE, set lastRevivalDate.
- Maturity: year-by-year bonus. A year is "on time" if all its instalments were paid within grace. No terminal bonus if the history has LAPSED or PAID_UP. Term plan pays 0.
- `maturityJob`: IN_FORCE and maturityDate reached → MATURED; payout to proposer = value minus loan; record loan RECOVERY.
- Claims: work out stateAtDeath **as of dateOfDeath** (unpaid = due on or before it and not paid by then; none → IN_FORCE; within grace → IN_GRACE; else PAID_UP at 3+ years or LAPSED). Call `claimAmount`. Loan figure = `accrue()` total at decision time. Early claim: approval needs a reviewNote of 20+ characters and an explicit "I have investigated" tick. On approval, in one transaction: `splitPayout`, payouts, loan recovery, DEATHCLAIMED. Not payable → only reject.

## Screens (inputs → outputs)

| Route (roles) | Input fields and validation | Output |
|---|---|---|
| /cashier | — | today's collection, record payment shortcut, proposals awaiting first premium, approved revivals awaiting payment |
| /claimsOfficer | — | pending claims, surrenders, loans, early-claim flags |
| /customer | — | own policy cards: status, sum assured, next due, loan outstanding, surrender value, actions |
| /installments | from, to, status, plan, mode, agent | table with days overdue, lapse risk chip, totals |
| /receipts | search, date range | list, receipt view |
| /receipts/new (CA, AG) | policy search, number of instalments (fills amount), amount, paymentMethod, referenceNumber | instalments being settled, receipt number |
| /receipts/[id] | CA: reverse with reason (confirm dialog) | receipt and reversal link |
| /policies/[id]/revival | health declaration text + tick when required | arrears, interest, total, days; request status |
| /revivals (UW, CA) | UW approve or decline (reason); CA paymentMethod, reference | queue with status |
| /policies/[id]/maturity | asOnDate | yearly bonus table and chart, terminal bonus, total |
| /claims | status filter | table with early flag |
| /claims/new (AG, CO) and /policies/[id]/claim | policy, dateOfDeath (not after business date), causeCategory, causeOfDeath | required documents list (claim form, death certificate, policy document, nominee identity and bank proof; FIR and post-mortem for accident), estimated amount |
| /claims/[id] (CO) | approve or reject, reason, reviewNote, mark nominee deceased | state at death, gross, loan, net, nominee split, payout records |
| /policies/[id]/timeline | — | animated status timeline with reason, date, user |
| /policies/[id]/surrender and /surrenders (CO) | request; approve or reject with reason | GSV, SSV, factor, value, loan, net payable |
| /policies/[id]/loan and /loans (CO) | amount (≤ max); approve with amount or reject; repayment amount, method, reference | surrender value, max loan, principal, interest to date, ledger |

Timeline, surrender and loan APIs are Member 3's: build against section 6 and show a clear "not available yet" state on 501.

Also write `docs/part2Rules.md` for your rules with worked examples.

Done when: AC-5, AC-6, AC-7, AC-9 pass and AC-11's receipt reversal reopens the instalment.

---

# PART 3: Member 3 — Mobile app and shared APIs
Backend for FR-16, FR-18, FR-19, FR-25, FR-26. BR-12, BR-13. All mobile screens.

## Backend
- Timeline from `policyStatusHistory`.
- Surrender: `yearsPaid` = floor(paid instalments / per year); premiums excluding first year = paid instalments numbered above per year. Approval recalculates, deducts loan total, records RECOVERY and payout, sets SURRENDERED.
- Loan: CU requests on IN_FORCE endowment with 3+ years; amount ≤ `maxLoan`, one open loan. CO approves (recheck), disbursement row, interest from that date. Repayment uses `repay()` (interest first); CLOSED at zero. CU repayment records a UPI or bank reference.
- `foreclosureJob`: accrue; if total ≥ current surrender value: loan FORECLOSED, policy FORECLOSED, recovery row.
- Dashboard and reports share **one query function per figure** so they always match (NFR-3). Premium collected = sum of receipt amounts in the month (reversals are negative, first premiums count). Lapsed = history moves to LAPSED in the month. Loan outstanding includes interest to the business date. Add supporting indexes only through a change request.
- CSV export escapes values starting with `= + - @`.

## App screens (FR mobile = Yes only)

Bottom nav — Customer: Home, Policies, Payments, Quote, More. Agent: Home, Customers, Dues, Quote, More. Drawer: profile, change password, logout.

| Screen (role) | Input | Output |
|---|---|---|
| Splash, onboarding (3 pages), login, request access | as web | role home |
| Customer home | — | cover total, next due, loan outstanding, policy cards, quick actions |
| Agent home + dashboard summary (FR-25) | month | own issued, collected, overdue, lapsed, open claims, loan outstanding |
| Quote (FR-01–03) | plan, DOB, sum assured, term, mode, tobacco | full breakdown or refusal reasons |
| New proposal (FR-05, 06; agent) | 4-step wizard, same fields as web | proposal number |
| My proposals, proposal status | filter | status stepper |
| Policies, policy detail, schedule, receipts (FR-10) | search | same as web |
| Due list (FR-11) | date range, status, plan, mode | days overdue, lapse risk, call button |
| Record payment (FR-12; agent) | policy, instalments, method, reference | receipt, share |
| Revival (FR-15) | health declaration | quote and request status |
| Timeline (FR-16) | — | status timeline |
| Maturity value (FR-17) | as-on date | yearly bonus and total |
| Surrender (FR-18) | request | value breakdown, status |
| Loan (FR-19) | amount; repayment amount and reference | eligibility, outstanding, ledger |
| Death claim (FR-20; agent) | policy, date, cause category, cause | documents needed, claim number, claim list |
| Agent reports (FR-26 "agent list only") | date range | own premium due and lapsed lists |

FR-23 and FR-24 apply to every screen. Staff functions (FR-04, 07–09, 13, 14, 21, 22) never appear in the app.

Also write `docs/part3Rules.md` for BR-12 and BR-13. Start with theme, widgets, navigation and mocks; switch `USE_MOCKS=false` as endpoints are merged.

Done when: AC-8 passes on web API and app, AC-10 loan approval is refused for a cashier, and dashboard figures equal report totals.

---

# 10. Git, merge and integration

- Branches: `feature/setupIssue`, `feature/premiumClaims`, `feature/mobileApis`. Commit per FR: `feat(FR-12): record payment`.
- Twice a day: `git fetch && git rebase origin/main`.
- Merge to `main` through pull requests in small slices, not once at the end. Suggested order: (1) Part 1 plans, proposals, issue; (2) Part 2 payments and lapse; (3) Part 3 loan, surrender, dashboard; (4) claims; (5) app.
- Another member reviews each PR: ownership respected, tests pass, no hardcoded data.

## Final integration checklist
1. Fresh clone: schema, seed, `npm test`, web build, `flutter analyze`, APK build.
2. API tests for AC-1 to AC-11; run each on web and, where mobile applies, in the app.
3. Sign in as each role and try another role's URL and another user's record id: must be refused.
4. Click every menu item at 360px and 1440px. No 501, no placeholder page, no dead button.
5. README: setup, demo logins, architecture diagrams, BRD gap decisions, known limits.

## 5-minute judge demo
1. Landing page and a public quote: ₹4,300 and ₹379.83 (monthly).
2. Agent proposal on the phone → underwriter approves → cashier receipt → issue (click twice: same policy).
3. Time machine past grace → policy lapses → revival quote with working shown.
4. Customer requests a loan on the phone → claims officer approves on web.
5. Death claim with loan deduction and nominee split.
6. Dashboard equals report; cashier is refused a loan approval; five wrong passwords lock.

Each member presents and explains their own business rules.
