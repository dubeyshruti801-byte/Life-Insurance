// BR-14 to BR-16. Owner: Member 2.
import { d, money, addMonths, ageOn } from './money.js';
// stateAtDeath: 'IN_FORCE' | 'IN_GRACE' | 'PAID_UP' | 'LAPSED' | 'CLOSED', worked out AS OF the date of death
export function claimAmount({ stateAtDeath, sumAssured, bonusEarned = 0, paidUpTotal = 0, unpaidInstallment = 0,
  premiumsPaid = 0, loanOutstanding = 0, dateOfDeath, commencementDate, lastRevivalDate = null, isSuicide = false }) {
  const riskStart = lastRevivalDate ?? commencementDate;
  const isEarlyClaim = dateOfDeath < addMonths(riskStart, 24);
  let gross = 0;
  if (stateAtDeath === 'IN_FORCE') gross = money(d(sumAssured).plus(bonusEarned));
  if (stateAtDeath === 'IN_GRACE') gross = money(d(sumAssured).plus(bonusEarned).minus(unpaidInstallment));
  if (stateAtDeath === 'PAID_UP') gross = paidUpTotal;
  if (gross > 0 && isSuicide && dateOfDeath < addMonths(commencementDate, 12)) gross = money(d(premiumsPaid).mul(0.8));
  const netPayable = Math.max(0, money(d(gross).minus(loanOutstanding)));
  return { payable: gross > 0, isEarlyClaim, grossAmount: gross, loanDeducted: Math.min(loanOutstanding, gross), netPayable };
}
export function splitPayout(netPayable, nominees, onDate) {
  const alive = nominees.filter((n) => !n.isDeceased);
  if (!alive.length) return [];
  const totalShare = alive.reduce((s, n) => s.plus(n.sharePercent), d(0));
  let given = d(0);
  return alive.map((n, i) => {
    const amount = i === alive.length - 1 ? money(d(netPayable).minus(given)) : money(d(netPayable).mul(n.sharePercent).div(totalShare));
    given = given.plus(amount);
    const minor = ageOn(n.dateOfBirth, onDate) < 18;
    return { nomineeId: n.id, payeeName: minor ? n.appointeeName : n.fullName,
      sharePercent: money(d(n.sharePercent).mul(100).div(totalShare)), amount };
  });
}
