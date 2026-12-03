import { mkdirSync } from 'node:fs';
import { createApp } from './app.js';
import { openDb, seedE1 } from './db.js';

const PORT = 3001;

mkdirSync('data', { recursive: true });
const db = openDb('data/bicicampus.db');
seedE1(db);

createApp(db).listen(PORT, () => {
  console.log(`API escuchando en http://localhost:${PORT}/api`);
});
