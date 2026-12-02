# Registro · E1

| Fase | Agente | Resultado | Vuelta | Evidencia |
|---|---|---|---|---|
| Requisitos | analista | FALLO · hook bloquea Write de historias.md (zona prohibida) | 1 | docs/trabajo/E1/registro.md |
| Requisitos | analista | OK · 5 historias, 26 CA, 6 dudas (tras arreglar el hook) | 2 | docs/trabajo/E1/historias.md |
| Cobertura | cobertura.js | COMPLETA · 7 reglas, 6 ejemplos, 6 avisos | 2 | docs/trabajo/E1/registro.md |
| Requisitos | analista | OK · 5 historias, 30 CA (según analista), 0 dudas · Feedback: feedback-v1.md | 3 | docs/trabajo/E1/historias.md |
| Cobertura | cobertura.js | COMPLETA · 7 reglas, 6 ejemplos, 38 filas, 29 CA contados | 3 | docs/trabajo/E1/registro.md |
| Puerta 1 | persona | APROBADA · docs/aprobaciones/E1-historias.md (Jose Alegre, 2026-12-02) | 3 | docs/aprobaciones/E1-historias.md |
| Planificación | planificador | OK · US-1 → #5, US-2 → #7, US-3 → #8, US-4 → #6, US-5 → #9 | 1 | docs/trabajo/E1/registro.md |

## Bloques

### Requisitos · vuelta 1 · 2026-12-02
RESULTADO: FALLO
AGENTE: analista
FICHEROS: ninguno (docs/epicas/E1.md ya existía y no se tocó)
NOTAS: El hook bloqueó el Write de docs/trabajo/E1/historias.md con "zona prohibida". El comando del hook se ejecuta con el rol `orquestador` (`proteger-rutas.js orquestador`) y no con `analista`, así que parece un fallo de configuración del frontmatter del analista. No he buscado otra vía. Tenía borrador de 3 historias (US-1 lista de estaciones, US-2 ficha, US-3 búsqueda de vehículos), 21 CA, 6 dudas y cobertura completa de R1–R7 (no guardado).

### Requisitos · vuelta 2 · 2026-12-02
RESULTADO: OK
AGENTE: analista
FICHEROS: docs/trabajo/E1/historias.md
NOTAS: 5 historias (US-1 a US-5), 26 CA y 6 dudas (orden por nombre con tildes, contenido de la ficha, validación de filtros, nombre del campo de batería baja, semáforo que exige modificar la semilla, estacionId de una estación inactiva). docs/epicas/E1.md ya existía y no se descargó.

### Cobertura · 2026-12-02
Reglas: 7 (tabla) · Ejemplos: 6 · Filas de cobertura: 28 · CA en historias: 26
Resultado: COMPLETA
Avisos: US-4 CA3, CA4, CA6, CA7, CA8 y US-5 CA3 no aparecen en la tabla de cobertura.

### Requisitos · vuelta 3 (con feedback-v1) · 2026-12-02
RESULTADO: OK
AGENTE: analista
FICHEROS: docs/trabajo/E1/historias.md
NOTAS: v2 con 5 historias y 30 CA (se añaden US-3 CA4, US-4 CA11 y CA12). Dudas: 0, las 6 se han cerrado con el feedback.
NOTAS: Los CA de US-5 usan bateriaBaja (booleano); FILTRO_INVALIDO 422 en US-4 CA11 y CA12. Se ha completado la tabla de cobertura con los CA que faltaban.
NOTAS: Propuesta de memoria: registrar en decisiones.md el orden alfabético en castellano, la ficha con todos los vehículos presentes, FILTRO_INVALIDO (422) y bateriaBaja.

### Cobertura · vuelta 3 · 2026-12-02
Reglas: 7 (tabla) · Ejemplos: 6 · Filas de cobertura: 38 · CA en historias: 29
Resultado: COMPLETA
Nota del orquestador: el analista dice 30 CA y el script cuenta 29 (26 + 3 añadidos = 29). Conviene que la persona lo compruebe en la puerta 1.

### Planificación · 2026-12-02
RESULTADO: OK
AGENTE: planificador
FICHEROS: ninguno
MAPA: US-1 → #5, US-2 → #7, US-3 → #8, US-4 → #6, US-5 → #9
NOTAS: Prioridad prioridad:alta (de E1). Estimaciones por nº de CA: US-1 M (6), US-2 M (4), US-3 M (4), US-4 L (12), US-5 S (3). Dependencias: US-2 y US-3 → #5; US-5 → #6; sin "Modifica". Labels creadas: historia, prioridad:alta, estimacion:S/M/L, estado:listo. Aviso: tras crear los issues, `gh issue list --label historia` devolvió [] (posible retraso de índice); la consulta sin filtro confirma los 5 issues con sus labels y títulos.
