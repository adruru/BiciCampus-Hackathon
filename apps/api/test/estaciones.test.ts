import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openSeededMemoryDb } from '../src/db.js';

interface Est {
  id: string;
  nombre: string;
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: string;
}

async function listar(db = openSeededMemoryDb()) {
  const res = await request(createApp(db)).get('/api/estaciones');
  expect(res.status).toBe(200);
  return res.body as Est[];
}

describe('US-1 estaciones', () => {
  it('[US-1] CA1 listado con la disponibilidad de ST-01', async () => {
    const body = await listar();
    expect(body).toHaveLength(8);
    const st01 = body.find((e) => e.id === 'ST-01')!;
    expect(st01.bicisDisponibles).toBe(10);
    expect(st01.patinetesDisponibles).toBe(4);
    expect(st01.docksLibres).toBe(2);
    expect(st01.semaforo).toBe('NORMAL');
  });

  it('[US-1] CA2 la estación inactiva no se lista', async () => {
    const db = openSeededMemoryDb();
    expect(db.prepare("SELECT activa FROM estaciones WHERE id = 'ST-09'").get()).toEqual({ activa: 0 });
    const body = await listar(db);
    expect(body.some((e) => e.id === 'ST-09')).toBe(false);
  });

  it('[US-1] CA3 un vehículo EN_USO libera su dock y no cuenta como disponible', async () => {
    const db = openSeededMemoryDb();
    db.prepare("UPDATE vehiculos SET estado = 'EN_USO', estacion_id = NULL WHERE id = 'B-001'").run();
    const st01 = (await listar(db)).find((e) => e.id === 'ST-01')!;
    expect(st01.bicisDisponibles).toBe(9);
    expect(st01.patinetesDisponibles).toBe(4);
    expect(st01.docksLibres).toBe(3);
  });

  it('[US-1] CA4 un vehículo AVERIADO ocupa dock pero no está disponible', async () => {
    const db = openSeededMemoryDb();
    expect(db.prepare("SELECT estado FROM vehiculos WHERE id = 'B-060'").get()).toEqual({ estado: 'AVERIADO' });
    const st08 = (await listar(db)).find((e) => e.id === 'ST-08')!;
    expect(st08.bicisDisponibles).toBe(4);
    expect(st08.patinetesDisponibles).toBe(2);
    expect(st08.docksLibres).toBe(9);
  });

  it('[US-1] CA5 un vehículo RESERVADO ocupa dock pero no está disponible', async () => {
    const db = openSeededMemoryDb();
    db.prepare("UPDATE vehiculos SET estado = 'RESERVADO' WHERE id = 'P-018'").run();
    const st07 = (await listar(db)).find((e) => e.id === 'ST-07')!;
    expect(st07.bicisDisponibles).toBe(5);
    expect(st07.patinetesDisponibles).toBe(0);
    expect(st07.docksLibres).toBe(6);
  });

  it('[US-1] CA6 las estaciones salen ordenadas por nombre', async () => {
    const body = await listar();
    expect(body.map((e) => e.nombre)).toEqual([
      'Acceso Camino de Vera',
      'Ágora',
      'Área Deportiva',
      'Biblioteca General',
      'CPI',
      'ETSA',
      'ETSID',
      'ETSINF',
    ]);
  });
});

interface Ficha {
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  vehiculos: { id: string; tipo: string; estado: string }[];
}

describe('US-3 ficha de estación', () => {
  const ficha = (id: string, db = openSeededMemoryDb()) =>
    request(createApp(db)).get(`/api/estaciones/${id}`);

  it('[US-3] CA1 ficha de ST-08 con una bici averiada', async () => {
    const res = await ficha('ST-08');
    expect(res.status).toBe(200);
    const b = res.body as Ficha;
    expect(b.bicisDisponibles).toBe(4);
    expect(b.patinetesDisponibles).toBe(2);
    expect(b.docksLibres).toBe(9);
  });

  it('[US-3] CA2 los vehículos de la ficha salen ordenados por id', async () => {
    const res = await ficha('ST-07');
    expect(res.status).toBe(200);
    expect((res.body as Ficha).vehiculos.map((v) => v.id)).toEqual([
      'B-051', 'B-052', 'B-053', 'B-054', 'B-055', 'P-018',
    ]);
  });

  it('[US-3] CA3 la ficha de una estación inactiva no existe', async () => {
    const res = await ficha('ST-09');
    expect(res.status).toBe(404);
    expect(res.body.vehiculos).toBeUndefined();
  });

  it('[US-3] CA4 la ficha incluye todos los vehículos presentes con su estado', async () => {
    const res = await ficha('ST-08');
    const v = (res.body as Ficha).vehiculos;
    expect(v.map((x) => x.id)).toEqual(['B-056', 'B-057', 'B-058', 'B-059', 'B-060', 'P-019', 'P-020']);
    expect(v.find((x) => x.id === 'B-060')!.estado).toBe('AVERIADO');
    expect(v.filter((x) => x.id !== 'B-060').every((x) => x.estado === 'DISPONIBLE')).toBe(true);
  });
});
