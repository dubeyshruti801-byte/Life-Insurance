# Part 2 Business Rules (Member 2)

Covers **BR-07 to BR-11** and **BR-14 to BR-16** with worked numerical examples.

---

## BR-07: Renewal Premium Collection & Whole Instalments (FR-12, FR-13)
- Only **`IN_FORCE`** policies can receive renewal payments. Lapsed policies must go through the Revival workflow.
- Payments are allocated **oldest due instalment first**.
- A payment must equal **one or more exact whole instalments** (`amount = k × installmentPremium`). Partial payments are refused (`422`).
- Advance payments are capped at **12 months** from the current business date.
- **Reversal (FR-13, AC-11)**: A Cashier can reverse a receipt by creating a new negative `REVERSAL` receipt linked via `reversesReceiptId`. The original receipt is never modified or deleted, a reversal cannot itself be reversed, and all allocated instalments reopen to `DUE`.

**Worked example (AC-5):**
- Instalment premium = `₹379.83` (monthly).
- Paying `₹500.00` → refused (`Payment must equal one or more whole instalments`).
- Paying `₹759.66` (`2 × 379.83`) → settles the 2 oldest due instalments.

---

## BR-08: Grace Period, Lapse & Paid-Up Conversion (FR-14)
- Grace period depends on payment mode:
  - **Monthly**: `15 days` (`plan.graceDaysMonthly`)
  - **Yearly / Half-Yearly / Quarterly**: `30 days` (`plan.graceDays`)
- When the daily `lapseJob` runs on `businessDate`:
  - If an `IN_FORCE` policy's oldest `DUE` instalment is past `dueDate + graceDays`:
    - If **fewer than 3 full years** of premiums have been paid → status moves to **`LAPSED`**.
    - If **3 or more full years** have been paid → status moves to **`PAID_UP`** (BR-11).

**Worked example (BR-11):**
- Sum Assured = `₹10,00,000`, Term = `15 years`, Mode = `YEARLY`, 3 instalments paid (`3` full years):
  - `paidUpSumAssured = 10,00,000 × 3 / 15 = ₹2,00,000.00`.

---

## BR-09: Policy Revival (FR-15, AC-6)
- Only **`LAPSED`** policies within **24 months (2 years)** of the oldest unpaid due date can be revived.
- Revival quote:
  - `arrearsAmount` = sum of all unpaid instalments due on or before `revivalDate`.
  - `interestAmount` = sum over each overdue instalment of `amount × 9% × daysBetween(dueDate, revivalDate) / 365`.
  - `totalAmount = arrearsAmount + interestAmount`.
  - If `daysElapsed > 180`, a signed **health declaration** is mandatory.
- On payment day, the Cashier's backend recalculates the revival quote for the current `businessDate`; the paid amount must match, a `REVIVAL` receipt is created, overdue instalments are marked `PAID`, `lastRevivalDate` is set, and the policy moves back to **`IN_FORCE`**.

**Worked example (AC-6):**
- 1 unpaid yearly instalment of `₹4,300.00` overdue by `100 days`:
  - `interest = 4300 × 0.09 × 100 / 365 = ₹106.03`
  - `totalAmount = 4300 + 106.03 = ₹4,406.03` (`healthDeclarationRequired = false`).

---

## BR-10: Maturity Benefit & Bonus (FR-17, AC-7)
- **Term plans**: Maturity value is `₹0.00` (G6).
- **Endowment plans**:
  - `yearlyBonus = (sumAssured / 1000) × bonusRatePer1000`.
  - A policy year earns its bonus **only if every instalment in that year was paid within the grace period**.
  - **Terminal Bonus** = `5% × sumAssured`, awarded **only if the policy history has never moved to `LAPSED` or `PAID_UP`**.
  - `maturityTotal = sumAssured + totalBonus + terminalBonus`.
- On maturity (`maturityJob`), any open loan + accrued interest is deducted (`RECOVERY`), and the net amount is recorded as a `MATURITY` payout to the proposer.

**Worked example (AC-7):**
- Endowment `₹10,00,000`, Term `15 years`, `bonusRatePer1000 = 45`, all 15 years paid on time, never lapsed:
  - `yearlyBonus = 1000 × 45 = ₹45,000/year` → `totalBonus = 15 × 45,000 = ₹6,75,000`
  - `terminalBonus = 5% × 10,00,000 = ₹50,000`
  - `total = 10,00,000 + 6,75,000 + 50,000 = ₹17,25,000.00`.

---

## BR-14 to BR-16: Death Claims & Nominee Payouts (FR-20, FR-21, FR-22, AC-9)
- **State at Death (G2)**: Evaluated **as of `dateOfDeath`**:
  - No unpaid instalments due on/before `dateOfDeath` → `IN_FORCE` (`sumAssured + bonusEarned`)
  - Unpaid instalment within grace on `dateOfDeath` → `IN_GRACE` (`sumAssured + bonusEarned - unpaidInstallment`)
  - Beyond grace with 3+ years paid → `PAID_UP` (`paidUpSumAssured + earnedPaidUpBonus`)
  - Beyond grace with < 3 years paid → `LAPSED` (`₹0`, not payable)
- **Early Claim (BR-16)**: `dateOfDeath` within 24 months of `commencementDate` (or `lastRevivalDate` if revived). Requires `investigated = true` and a `reviewNote` of at least 20 characters before approval.
- **Suicide Clause (BR-15, G12)**: If `causeCategory === 'SUICIDE'` and `dateOfDeath < commencementDate + 12 months` (measured from commencement, not revival), gross benefit is **80% of premiums paid**.
- **Loan Deduction & Nominee Split (AC-9, G11)**:
  - Open loan + accrued interest up to decision date is deducted from `grossAmount`.
  - `netPayable` is split across **surviving** nominees proportionally to `sharePercent` (minor nominees are paid through `appointeeName`).
  - If all nominees are marked deceased, approval is blocked for manual legal review (G11).

**Worked example (AC-9):**
- `IN_FORCE` Endowment `₹10,00,000` + `₹1,80,000` bonus = `₹11,80,000` gross.
- Open loan + accrued interest = `₹52,000` → `netPayable = ₹11,28,000`.
- Two surviving nominees (60% / 40%) → `₹6,76,800.00` and `₹4,51,200.00`.
