# Part 3 Business Rules — Surrender Value, Policy Loans, Foreclosure & Analytics (Member 3)

This document explains Member 3's business rules from `docs/BRD.pdf` (BR-12, BR-13, NFR-3) and the team's BRD gap decisions (G5, G6) with worked examples.

---

## BR-12: Policy Surrender Value (FR-18)

### Eligibility Rules
- **Plan type (Decision G6):** Only **Endowment** plans have surrender value. **Term** plans pay `₹0` and cannot be surrendered.
- **Policy status:** Allowed only when the policy is `IN_FORCE` or `PAID_UP`.
- **Minimum duration:** At least **3 full years** of premiums must be paid:
  $$\text{yearsPaid} = \left\lfloor \frac{\text{paidInstalmentsCount}}{\text{instalmentsPerYear}} \right\rfloor \ge 3$$

### Calculation Formula
The surrender value is the **higher** of Guaranteed Surrender Value (GSV) and Special Surrender Value (SSV):
1. **GSV (Guaranteed Surrender Value):**
   - `30%` of total premiums paid **excluding the first policy year** (instalments with sequence number `> instalmentsPerYear`).
2. **SSV (Special Surrender Value):**
   - Paid-up Sum Assured: $\text{sumAssured} \times \frac{\text{yearsPaid}}{\text{termYears}}$
   - Accrued bonus calculated on the paid-up sum assured (`bonusRatePer1000 × paidUpSumAssured / 1000` per full year paid, no terminal bonus).
   - Surrender factor by `yearsPaid`:
     - `3` years: `0.35`
     - `4 to 5` years: `0.45`
     - `6 to 10` years: `0.60`
     - `> 10` years: `0.75`
   - $\text{SSV} = (\text{paidUpSumAssured} + \text{bonus}) \times \text{factor}$
3. **Gross & Net Surrender Payable:**
   - $\text{surrenderValue} = \max(\text{GSV}, \text{SSV})$
   - Any open policy loan principal plus accrued interest up to the business date is deducted first (`loanOutstanding`), recording a `RECOVERY` loan transaction on approval:
   - $\text{netPayable} = \max(0, \text{surrenderValue} - \text{loanOutstanding})$
4. **Status transition:** On Claims Officer approval, `statusService.changeStatus` moves the policy to `SURRENDERED` and records a payout to the proposer.

### Worked Example (AC-8)
- Policy: Secure Endowment, Sum Assured `₹10,00,000`, Term `20` years, Bonus `₹45` per `₹1,000`, Annual Premium `₹4,300` (Yearly mode, `1` instalment/year), `5` full years paid (`5` instalments paid).
- **GSV:** Premiums excluding year 1 = `4 × ₹4,300 = ₹17,200`. `30% × ₹17,200 = ₹5,160.00`.
- **Paid-up SA:** `₹10,00,000 × 5 / 20 = ₹2,50,000.00`.
- **Bonus on Paid-up SA:** `(45 × 2,50,000 / 1,000) × 5 = 11,250 × 5 = ₹56,250.00` (total `₹3,06,250.00`).
- **SSV Factor (5 years):** `0.45`.
- **SSV:** `₹3,06,250 × 0.45 = ₹1,37,812.50`.
- **Surrender Value:** `max(₹5,160.00, ₹1,37,812.50) = ₹1,37,812.50`.

---

## BR-13: Policy Loan, Daily Interest & Foreclosure (FR-19)

### Eligibility & Request Rules
- **Status & Plan (Decisions G5, G6):** Allowed only on `IN_FORCE` **Endowment** policies with at least **3 full years** paid. Term plans and `PAID_UP` / `LAPSED` policies cannot take new loans.
- **One open loan:** A policy may have at most one open/pending loan at any time (enforced in DB and service).
- **Maximum loan limit:**
  $$\text{maxLoan} = \text{round}_2(0.80 \times \text{surrenderValue})$$
- **Approval role (AC-10):** Only **Claims Officer** (`CLAIMS_OFFICER`) may approve or reject a loan request. Any other role (e.g., Cashier) receives `403 Forbidden`.

### Interest Accrual & Repayments
- **Simple daily interest:** `10%` per annum on outstanding principal using exact calendar days (`year = 365` days per BRD §6.2) from disbursement date to the current business date (`settingsService.getBusinessDate()`).
- **Repayment allocation:** Repayments clear **accrued interest first**, and any remainder reduces **principal**.
- When `principalOutstanding + accruedInterest == 0`, the loan transitions to `CLOSED`.
- **Deduction from payouts:** Any open loan plus accrued interest is automatically deducted from Surrender, Maturity, or Death Claim payouts with a `RECOVERY` entry.

### Foreclosure Rule (Daily Job & Decision G5)
- On each daily job run (`foreclosureJob`), for every open loan on an `IN_FORCE` policy:
  - Accrue interest up to `businessDate` and compute current `surrenderValue`.
  - If $\text{principalOutstanding} + \text{accruedInterest} \ge \text{surrenderValue}$:
    - Mark the loan `FORECLOSED` and insert a `RECOVERY` transaction.
    - Transition the policy to `FORECLOSED` via `statusService.changeStatus`.
- If a policy with an existing loan later became `PAID_UP`, it is **not** foreclosed (Decision G5); instead, the loan continues accruing and is recovered from future payouts.

### Worked Example (AC-8)
- From the BR-12 surrender example (`surrenderValue = ₹1,37,812.50`):
  $$\text{maxLoan} = 80\% \times ₹1,37,812.50 = ₹1,10,250.00$$
- Suppose `₹1,10,250.00` is disbursed and `36` days pass:
  - Daily interest = `1,10,250.00 × 0.10 × 36 / 365 = ₹1,087.40`.
  - Total outstanding = `₹1,11,337.40`.
  - If the customer repays `₹5,000.00`, `₹1,087.40` clears interest first and `₹3,912.60` reduces principal to `₹1,06,337.40`.

---

## FR-16, FR-25 & FR-26: Timeline, Dashboard & Reports Consistency (NFR-3)

- **Timeline (FR-16):** Reads immutable `policyStatusHistory` rows joined with acting user names, ordered chronologically by status transition.
- **Single Source of Truth (NFR-3):** Dashboard (`GET /dashboard?month=YYYY-MM` and `GET /dashboard/summary?month=YYYY-MM`) and Reports (`GET /reports/:type`) invoke the same shared query helpers for:
  - `policiesIssued` (policies with `commencementDate` in month)
  - `premiumCollected` (sum of `receipts.amount` in month, including first premiums and negative reversals — AC-11)
  - `installmentsOverdue` (unpaid instalments due before `businessDate`)
  - `policiesLapsed` (`policyStatusHistory` transitions to `LAPSED` in month)
  - `openClaims` (claims in `PENDING` / `INVESTIGATING` state)
  - `loanOutstanding` (sum of `principal + accrued interest` up to `businessDate` across open loans)
- **CSV Formula Escaping:** Report CSV exports neutralize leading `=`, `+`, `-`, `@` characters to prevent spreadsheet formula injection.
