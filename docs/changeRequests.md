# Changes requested to shared files

## CR-01 · Multi-origin CORS in `backend/src/app.js` & `backend/.env.example` (Approved by team)
- **Why:** Running Next.js Web (`http://localhost:3000`) and Flutter Web Chrome (`http://localhost:5050`) concurrently requires comma-separated `CORS_ORIGIN` support and non-production `localhost` / `127.0.0.1` origin allowance alongside `credentials: true`.
- **Files:** `backend/src/app.js`, `backend/.env.example`.

## CR-02 · Cross-viewport responsiveness & UI polish in `web/src/**` (Approved by user)
- **Why:** Fix overlap, clipping, horizontal overflow, toggle thumb bounds, password eye-icon spacing, mobile table totals, and tablet KPI grid wrapping across `360px`, `768px`, and `1024px–1440px` viewports while adding smooth `motion/react` transitions and interactive landing cards.
- **Files:** `web/src/app/globals.css`, `web/src/app/providers.js`, `web/src/app/(auth)/layout.js`, `web/src/app/(auth)/login/page.js`, `web/src/app/(portal)/layout.js`, `web/src/app/(portal)/policies/[id]/layout.js`, `web/src/components/ui/{accordion,bottomNav,breakdown,card,dataTable,dateField,drawer,dropdownMenu,modal,moneyField,navbar,select,statCard,statusChip,stepper,tabs,textField,timeline,toast,toggle}.js`, `web/src/app/(public)/page.js`, and responsive portal views under `web/src/app/(portal)/{admin,agent,cashier,changePassword,claims,claimsOfficer,customer,dashboard,installments,loans,policies,proposals,receipts,reports,revivals,surrenders,underwriter}/**`.

## CR-03 · Stateless HS256 JWT Authentication
- **Why:** Shifted from opaque `sessions` table tokens to stateless HS256 JWTs (`backend/src/utils/jwt.js`, `authService.js`, `authMiddleware.js`) using Node's built-in `crypto` (zero new dependencies).
