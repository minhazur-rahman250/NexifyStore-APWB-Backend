import { existsSync, mkdirSync } from 'node:fs';
import { createApp } from './app.js';
import { readConfig } from './common/config.js';

if (existsSync('.env')) process.loadEnvFile('.env');
const config = readConfig();
if (!config.databaseUrl) mkdirSync('.data', { recursive: true });
const app = await createApp(config, '.data/db');
await app.listen(config.port);
console.log(`NexifyStore API: http://localhost:${config.port}`);
