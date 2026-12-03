## Why

No existe monorepo: sin él el CI termina en verde sin ejecutar nada y el implementador (que solo puede hacer `npm ci`) no puede construir ninguna historia.

## What Changes

- Monorepo npm workspaces (`apps/*`, `packages/*`) con los scripts `dev`, `test`, `build` y `seed`.
- `apps/api`: Express 5 + TypeScript + better-sqlite3 + zod, Vitest y Supertest, puerto 3001, prefijo `/api`, `GET /api/health`.
- `apps/web`: React + Vite vacío, puerto 5173, proxy `/api` → 3001.
- Todas las dependencias (también las de desarrollo y los `@types`) instaladas y `package-lock.json` commiteado.
- Script `seed` sin datos.

Fuera de alcance: lógica de negocio, esquema de BD, datos semilla de épicas, UI.

## Impact

Código nuevo en `apps/`, `package.json`, `package-lock.json`, `tsconfig.base.json`. Sin cambios en `.claude/`, `.github/` ni épicas.
