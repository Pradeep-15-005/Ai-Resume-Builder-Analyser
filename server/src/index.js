import { createApp } from './app.js';
import { config, getAiConfigStatus } from './config.js';

const app = createApp();

app.listen(config.port, () => {
  const aiStatus = getAiConfigStatus();
  console.log(`AI Resume Builder & Analyzer API listening on http://localhost:${config.port}`);
  console.log(`SQLite database: ${config.databasePath}`);
  console.log(
    aiStatus.configured
      ? `AI provider configured: ${aiStatus.provider} (${aiStatus.model})`
      : `AI provider NOT configured yet. Missing: ${aiStatus.missingFields.join(', ')}`
  );
});
