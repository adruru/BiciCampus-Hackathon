---
name: redactar-gherkin
description: Formato y reglas de los criterios de aceptación (CA) en Gherkin de BiciCampus: Escenario CAx, Dado/Cuando/Entonces, cita de la regla de la épica, datos semilla y códigos de error literales. Úsalo al escribir los CA de una historia (analista) o al comprobar si un test cubre de verdad un CA (revisor-qa).
---

# redactar-gherkin

Un CA es el contrato entre la épica y el test: tiene que poder convertirse en un test **sin hacer
preguntas**. Esta skill es la única fuente de estas reglas; los agentes la citan y no las copian.

## Formato

````markdown
```gherkin
# Cubre <EPICA> R<n>[, R<m>]
Escenario: CA<x> <nombre corto>
  Dado <contexto con datos concretos de la semilla>
  Y <más contexto, si hace falta>
  Cuando <una sola acción>
  Entonces <resultado exacto>
  Y <más efectos comprobables, si los hay>
```
````

- Palabras clave en castellano: `Escenario`, `Dado`, `Cuando`, `Entonces`, `Y`.
- `CAx` se numera **dentro de cada historia** (CA1, CA2…). El test se llama `it('[US-n] CAx …')` y el
  escenario del change de OpenSpec, `#### Scenario: CAx …`: el mismo `CAx` en los tres sitios.
- La línea `# Cubre <EPICA> R<n>` va justo encima del escenario. Si la épica numera las reglas con una
  lista sin `R` (E5), cita la posición como `R<n>`. Un ejemplo de la épica se cita como
  `# Cubre <EPICA> Ejemplo: <Caso>`.

## Reglas

1. **Un solo `Cuando`** por escenario. Dos acciones son dos escenarios.
2. **Datos de la semilla**, nunca genéricos: `u1`, `ST-01`, `B-060`, `P-018`, «martes 1-dic-2026, 09:10».
   Nada de «un usuario cualquiera» ni «una estación».
3. **Reloj explícito** cuando la regla depende de la hora o de la fecha (zona `Europe/Madrid`).
4. **Códigos de error, estados y nombres del contrato literales** (`BATERIA_INSUFICIENTE`, `EN_USO`,
   `docksLibres`), con el HTTP si la épica lo da. No se traducen ni se inventan.
5. **Importes en céntimos o en euros tal como los da la épica**, sin redondear.
6. **Un escenario de error o de límite** por cada uno que defina la épica (p. ej. 19 % frente a 20 %).
7. El `Entonces` dice **un efecto comprobable**: un valor, un estado, un código. «Funciona bien» o
   «responde correctamente» no valen.
8. Nada de detalles de implementación (tablas, funciones, componentes): solo comportamiento observable.

## Ejemplo

```gherkin
# Cubre E2 R5
Escenario: CA3 patinete sin batería suficiente
  Dado que es martes 1-dic-2026 a las 09:10
  Y P-018 está DISPONIBLE en ST-07 con un 19 % de batería
  Cuando u1 intenta desbloquear P-018
  Entonces la respuesta es un error con code BATERIA_INSUFICIENTE
  Y P-018 sigue DISPONIBLE
```

## Para el revisor-qa: ¿el test cubre el CA?

Un test cubre su CA solo si:

- se llama `[US-n] CAx` con el mismo `CAx`;
- prepara el `Dado` con los mismos datos (o la semilla) y el mismo reloj;
- ejecuta **la** acción del `Cuando`;
- comprueba **cada** `Entonces`/`Y` con aserciones concretas (código, estado, valor), no solo el status
  `200` o que no lance;
- fallaría si el código no cumpliera la regla (un test que no puede fallar no cubre nada).
