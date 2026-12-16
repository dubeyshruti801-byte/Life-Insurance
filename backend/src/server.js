import app from './app.js';
import { env } from './config/env.js';
import { startDailyCron } from './jobs/dailyJob.js';

app.listen(env.port, () => {
  console.log(`Life Insurance API listening on http://localhost:${env.port}`);
});

startDailyCron();
