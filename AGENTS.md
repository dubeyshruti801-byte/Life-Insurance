# Life Insurance: project rules (read every task)
- The full spec is `docs/MASTER_PROMPT.md`. The requirements are `docs/BRD.pdf`. Read both before planning.
- Ask which MEMBER (1, 2 or 3) you are working for if not told. Edit only that member's files (spec section 5).
- Never change schema, API paths, response fields, dependencies or `calculations/` without a note in `docs/changeRequests.md` and team agreement.
- Stack: Express 5 + mysql2 (controllers/ and routes/, camelCase), Next.js + Tailwind (JavaScript), Flutter. No TypeScript, no ORM.
- All money and status logic is server side. Parameterised SQL only. Scope every query by role (scopeService).
- UI: rounded neubrutalism, spec section 7. No sharp corners.
- Run tests and open the screen before saying it works. Commit per FR. Never push feature work straight to main.
