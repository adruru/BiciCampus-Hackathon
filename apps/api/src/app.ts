import express from 'express';

export function createApp() {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.get('/health', (_req, res) => {
    res.json({ ok: true });
  });
  app.use('/api', api);

  return app;
}
