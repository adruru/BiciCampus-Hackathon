import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openSeededMemoryDb } from '../src/db.js';

const ST07 = ['B-051', 'B-052', 'B-053', 'B-054', 'B-055', 'P-018'];

async function st07(db: ReturnType<typeof openSeededMemoryDb>) {
  const res = await request(createApp(db)).get('/api/estaciones');
  expect(res.status).toBe(200);
  return (res.body as { id: string; semaforo: string; docksLibres: number }[]).find(
    (e) => e.id === 'ST-07',
  )!;
}

function preparar(capacidad: number, estado: string, disponible?: string) {
  const db = openSeededMemoryDb();
  db.prepare("UPDATE estaciones SET capacidad = ? WHERE id = 'ST-07'").run(capacidad);
  db.prepare(
    `UPDATE vehiculos SET estado = ? WHERE id IN (${ST07.map(() => '?').join(',')})`,
  ).run(estado, ...ST07);
  if (disponible) {
    db.prepare("UPDATE vehiculos SET estado = 'DISPONIBLE' WHERE id = ?").run(disponible);
  }
  return db;
}

describe('US-2 semáforo de estación', () => {
  it('[US-2] CA1 estación sin vehículos disponibles es VACIA', async () => {
    const r = await st07(preparar(12, 'RESERVADO'));
    expect(r.docksLibres).toBe(6);
    expect(r.semaforo).toBe('VACIA');
  });

  it('[US-2] CA2 estación sin docks libres es LLENA', async () => {
    const r = await st07(preparar(6, 'RESERVADO', 'B-051'));
    expect(r.docksLibres).toBe(0);
    expect(r.semaforo).toBe('LLENA');
  });

  it('[US-2] CA3 si es VACIA y LLENA a la vez, gana LLENA', async () => {
    const r = await st07(preparar(6, 'AVERIADO'));
    expect(r.docksLibres).toBe(0);
    expect(r.semaforo).toBe('LLENA');
  });

  it('[US-2] CA4 límite de un dock libre es NORMAL', async () => {
    const r = await st07(preparar(7, 'RESERVADO', 'B-051'));
    expect(r.docksLibres).toBe(1);
    expect(r.semaforo).toBe('NORMAL');
  });
});
