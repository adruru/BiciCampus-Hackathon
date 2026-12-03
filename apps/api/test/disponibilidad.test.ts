import { describe, expect, it } from 'vitest';
import { calcularDisponibilidad } from '../src/domain/disponibilidad.js';

describe('calcularDisponibilidad', () => {
  it('cuenta DISPONIBLE y ocupa dock', () => {
    const r = calcularDisponibilidad(5, [
      { tipo: 'BICI', estado: 'DISPONIBLE' },
      { tipo: 'PATINETE', estado: 'DISPONIBLE' },
    ]);
    expect(r).toEqual({ bicisDisponibles: 1, patinetesDisponibles: 1, docksLibres: 3, semaforo: 'NORMAL' });
  });
  it('RESERVADO ocupa dock y no está disponible', () => {
    const r = calcularDisponibilidad(5, [{ tipo: 'BICI', estado: 'RESERVADO' }]);
    expect(r.bicisDisponibles).toBe(0);
    expect(r.docksLibres).toBe(4);
  });
  it('EN_USO no ocupa dock ni está disponible', () => {
    const r = calcularDisponibilidad(5, [{ tipo: 'BICI', estado: 'EN_USO' }]);
    expect(r.bicisDisponibles).toBe(0);
    expect(r.docksLibres).toBe(5);
  });
  it('AVERIADO ocupa dock y no está disponible', () => {
    const r = calcularDisponibilidad(5, [{ tipo: 'PATINETE', estado: 'AVERIADO' }]);
    expect(r.patinetesDisponibles).toBe(0);
    expect(r.docksLibres).toBe(4);
    expect(r.semaforo).toBe('VACIA');
  });
  it('límite docksLibres 1 con un disponible es NORMAL', () => {
    const r = calcularDisponibilidad(2, [{ tipo: 'BICI', estado: 'DISPONIBLE' }]);
    expect(r.docksLibres).toBe(1);
    expect(r.semaforo).toBe('NORMAL');
  });
  it('límite docksLibres 0 con un disponible es LLENA', () => {
    const r = calcularDisponibilidad(1, [{ tipo: 'BICI', estado: 'DISPONIBLE' }]);
    expect(r.semaforo).toBe('LLENA');
  });
  it('sin vehículos y con docks libres es VACIA', () => {
    expect(calcularDisponibilidad(3, []).semaforo).toBe('VACIA');
  });
  it('LLENA gana a VACIA', () => {
    const r = calcularDisponibilidad(1, [{ tipo: 'BICI', estado: 'AVERIADO' }]);
    expect(r.semaforo).toBe('LLENA');
  });
});
