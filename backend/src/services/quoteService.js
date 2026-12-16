import { calculateQuote } from '../calculations/quoteCalculation.js';
import { AppError } from '../utils/response.js';
import { planService } from './planService.js';
import { settingsService } from './settingsService.js';

export const quoteService = {
  async calculate({ planId, dateOfBirth, sumAssured, termYears, paymentMode, tobaccoUse }) {
    const plan = await planService.getById(planId);
    if (!plan.isActive) {
      throw new AppError(422, 'PLAN_INACTIVE', 'Selected plan is currently inactive.');
    }
    const onDate = await settingsService.getBusinessDate();
    const quoteSettings = await settingsService.getQuoteSettings();
    return calculateQuote(
      { dateOfBirth, sumAssured, termYears, paymentMode, tobaccoUse, onDate },
      plan,
      quoteSettings
    );
  },
};
