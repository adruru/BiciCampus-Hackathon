# Lecciones

Formato: **qué falló** · qué agente se cambió · vueltas. Lo escribe el orquestador al cerrar una historia
o al llegar a un tope. Máximo una página: si crece, se resume.

| Qué falló | Agente cambiado | Vueltas | Fecha |
|---|---|---|---|
| `cobertura.js` dio E1 por COMPLETA con 6 CA fuera de la tabla de cobertura (US-4 CA3, CA4, CA6, CA7, CA8; US-5 CA3): solo avisaba | `cobertura.js` (ahora falla y lista los CA que faltan) y `analista` (regla: todos los CA en la tabla) | 1 (ciclo 1 de E1) | 2026-12-02 |
| Verificar issues con gh issue view por número, no con gh issue list --label: el buscador de GitHub tarda en indexar y da falsos vacíos | `planificador` (paso 8: verifica por número con `gh issue view <n> --json number,title,labels`) | 1 (ciclo 1 de E1) | 2026-12-02 |
| El PR de requisitos de E1 (#10) se fusionó sin `docs/epicas/E1.md` y el especificador falló por no tener la épica | `orquestador` (comprueba que existen épica, `historias.md` y aprobación antes del commit y el PR, y los incluye en el commit; si falta alguno, no hace PR y avisa) | 1 (ciclo 1 de E1) | 2026-12-02 |
| El implementador de US-2 devolvió `FALLO` porque no había `node_modules` (no puede instalar paquetes) y no pudo ejecutar los tests; una persona hizo `npm ci` y se relanzó | ninguno (entorno): el orquestador debería comprobar `node_modules` antes de lanzar al implementador y pedir `npm ci` si falta | 1 reintento (US-2) | 2026-12-03 |
