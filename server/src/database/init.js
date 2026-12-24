import { config } from '../config.js';
import { initDatabase } from './db.js';

initDatabase(config.databasePath);
console.log(`SQLite database initialized at: ${config.databasePath}`);
