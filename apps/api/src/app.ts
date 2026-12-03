import express from 'express';
import { openSeededMemoryDb, type Db } from './db.js';
import { estacionesRouter } from './estaciones.js';

export function createApp(db: Db = openSeededMemoryDb()) {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  api.use(estacionesRouter(db));
  app.use('/api', api);

  return app;
}
