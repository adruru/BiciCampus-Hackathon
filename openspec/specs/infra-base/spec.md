# infra-base Specification

## Purpose

TBD - created by archiving change infra-base. Update Purpose after archive.

## Requirements

### Requirement: Monorepo arrancable
El sistema SHALL poder instalarse con `npm install` y arrancarse con `npm run dev`, levantando la API en el puerto 3001 y la web en el puerto 5173 con proxy de `/api` a 3001.

#### Scenario: arranque con un solo comando
- **WHEN** se ejecuta `npm install && npm run dev` en la raíz
- **THEN** la API escucha en el puerto 3001 y la web en el 5173

### Requirement: Endpoint de salud
El sistema SHALL responder `GET /api/health` con HTTP 200 y el cuerpo `{ "ok": true }`.

#### Scenario: health responde ok
- **WHEN** se consulta `GET /api/health`
- **THEN** la respuesta es 200 con el cuerpo `{ "ok": true }`

### Requirement: Web vacía
La web SHALL arrancar sin funcionalidad de negocio.

#### Scenario: la web arranca vacía
- **WHEN** se abre `http://localhost:5173`
- **THEN** se muestra una página sin funcionalidad de negocio

### Requirement: Scripts de la raíz
El `package.json` raíz SHALL ofrecer `dev`, `test`, `build` y `seed`, y `npm test` SHALL pasar.

#### Scenario: tests en verde
- **WHEN** se ejecuta `npm ci && npm run build && npm test`
- **THEN** los tres comandos terminan con código 0
