import { mkdirSync } from 'node:fs';
import { openDb, seedE1 } from './db.js';

mkdirSync('data', { recursive: true });
seedE1(openDb('data/bicicampus.db'));
console.log('seed: datos de E1 cargados');
