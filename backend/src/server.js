import app from './app.js';
import { env } from './config/env.js';
import { startDailyCron } from './jobs/dailyJob.js';

app.listen(env.port, env.host, () => {
  console.log(`Life Insurance API listening on http://${env.host}:${env.port}`);
});

startDailyCron();
