import cron from 'node-cron';
import { runLapseJob } from './lapseJob.js';
import { runMaturityJob } from './maturityJob.js';
import { runForeclosureJob } from './foreclosureJob.js';

export async function runDailyJob(userId = null) {
  const lapse = await runLapseJob(userId);
  const maturity = await runMaturityJob(userId);
  const foreclosure = await runForeclosureJob(userId);
  return {
    lapsed: lapse.lapsed || 0,
    paidUp: lapse.paidUp || 0,
    matured: maturity.matured || 0,
    foreclosed: foreclosure.foreclosed || 0,
  };
}

export function startDailyCron() {
  return cron.schedule('5 0 * * *', async () => {
    try {
      await runDailyJob(null);
    } catch (err) {
      console.error('Daily job failed:', err);
    }
  });
}
