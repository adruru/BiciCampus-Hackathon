## 1. Monorepo
- [x] 1.1 `package.json` raíz con workspaces y scripts `dev`, `test`, `build`, `seed`
- [x] 1.2 `tsconfig.base.json` estricto

## 2. API
- [x] 2.1 `apps/api` con Express 5, zod, better-sqlite3, TypeScript, Vitest, Supertest
- [x] 2.2 `createApp()` con prefijo `/api` y `GET /api/health`; arranque en 3001
- [x] 2.3 Script `seed` vacío
- [x] 2.4 Test de `GET /api/health`

## 3. Web
- [x] 3.1 `apps/web` React + Vite en 5173 con proxy `/api` → 3001, página vacía

## 4. Verificación
- [x] 4.1 `npm ci`, `npm run build` y `npm test` en verde
