# Part 1 Business Rules (Member 1)

Covers **BR-01 to BR-06** with worked numerical examples.

---

## BR-01: Eligibility & Plan Limits (FR-01)
- Age is calculated in **completed years on the business date** (`G8`).
- A quote is refused with all failing reasons listed if any of these fail:
  - `minEntryAge <= age <= maxEntryAge` (e.g., 18–55)
  - `minTerm <= termYears <= maxTerm` (e.g., 5–30)
  - `age + termYears <= maxMaturityAge` (e.g., 75)
  - `minSumAssured <= sumAssured <= maxSumAssured` and `sumAssured % sumAssuredStep === 0`
  - An age-band rate exists for `age`.

**Worked example (AC-2):**
- Age `58` on `Secure Endowment` (`maxEntryAge = 55`) → refused (`Entry age above 55`, `No rate set for age 58`).

---

## BR-02 to BR-04: Premium Calculation (FR-02, FR-03, AC-1)
1. **Base Premium**: `(sumAssured / 1000) × ratePer1000`
2. **Term Factor**: `1.10` for `term <= 10`, `1.00` for `11–20`, `0.95` for `>= 21`
3. **High Sum Assured Rebate (BR-03)**: If `sumAssured >= ₹10,00,000`, subtract `(sumAssured / 1000) × 0.20`
4. **Tobacco Loading (BR-04)**: If `tobaccoUse = true`, add `25%` of the post-rebate premium
5. **Annual Premium**: Rounded half-up to 2 decimals
6. **Modal Loading & Instalment (BR-04)**:
   - `YEARLY`: `0%` (1/yr), `HALF_YEARLY`: `+2%` (2/yr), `QUARTERLY`: `+4%` (4/yr), `MONTHLY`: `+6%` (12/yr)
   - `installmentPremium = annual × (1 + modalLoading) / installmentsPerYear`

**Worked example (AC-1):**
- Age `30` (rate `4.50`), `sumAssured = ₹10,00,000`, `termYears = 15` (`1.00`), `tobaccoUse = false`:
  - `base = 1000 × 4.50 = ₹4,500.00`
  - `rebate = 1000 × 0.20 = ₹200.00`
  - `annual = ₹4,300.00`
  - `MONTHLY` (`+6%`): `4300 × 1.06 / 12 = ₹379.83`.

---

## BR-05: Nominees & Appointees (FR-06, AC-3)
- 1 to 3 nominees per proposal.
- Total `sharePercent` across all nominees must equal **100%**.
- Any nominee under age 18 on the business date must have an `appointeeName`.

---

## BR-06: Proposal Approval, First Receipt & Idempotent Issue (FR-07 to FR-10)
1. **Proposal**: Agent or Underwriter creates (`PENDING`), proposer must be 18+, mobile & PAN unique.
2. **UW Decision**: Underwriter approves (`APPROVED`) or declines (`DECLINED` with reason).
3. **First Receipt**: Cashier records `FIRST_PREMIUM` (`amount` = 1+ whole `installmentPremium`).
4. **Idempotent Issue**: Underwriter issues the policy inside a transaction (`SELECT ... FOR UPDATE`). Calling issue twice returns the existing policy without creating duplicates.
5. **Schedule**: Generates `termYears × installmentsPerYear` instalments, marks the first instalment(s) `PAID`, and sets status `IN_FORCE`.
