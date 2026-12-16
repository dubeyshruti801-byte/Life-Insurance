// BR-05 and the appointee rule of FR-06. Owner: Member 1.
import { d, ageOn } from './money.js';
export function checkNominees(nominees, onDate) {
  const errors = [];
  if (nominees.length < 1 || nominees.length > 3) errors.push('Add 1 to 3 nominees');
  const total = nominees.reduce((s, n) => s.plus(n.sharePercent), d(0));
  if (!total.eq(100)) errors.push(`Nominee shares must total 100%, total is ${total.toNumber()}`);
  nominees.forEach((n) => {
    if (!(n.sharePercent > 0)) errors.push(`${n.fullName}: share must be above 0`);
    if (ageOn(n.dateOfBirth, onDate) < 18 && !n.appointeeName) errors.push(`${n.fullName} is under 18 and needs an appointee`);
  });
  return errors;
}
