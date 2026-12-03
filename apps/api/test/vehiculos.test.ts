import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { openSeededMemoryDb } from '../src/db.js';

async function buscar(query: string, db = openSeededMemoryDb()) {
  return request(createApp(db)).get(`/api/vehiculos${query}`);
}

async function ids(query: string, db = openSeededMemoryDb()) {
  const res = await buscar(query, db);
  expect(res.status).toBe(200);
  return (res.body as { id: string }[]).map((v) => v.id);
}

const rango = (p: string, a: number, b: number) =>
  Array.from({ length: b - a + 1 }, (_, i) => `${p}-${String(a + i).padStart(3, '0')}`);

describe('US-4 buscar vehículos', () => {
  it('[US-4] CA1 filtro por tipo y batería mínima', async () => {
    const r = await ids('?tipo=PATINETE&bateriaMin=20');
    expect(r).toEqual(rango('P', 1, 17));
    expect(r).not.toContain('P-018');
    expect(r).not.toContain('P-019');
    expect(r).not.toContain('P-020');
  });

  it('[US-4] CA2 bateriaMin solo devuelve patinetes', async () => {
    expect(await ids('?tipo=BICI&bateriaMin=50')).toEqual([]);
  });

  it('[US-4] CA3 bateriaMin sin tipo excluye las bicis', async () => {
    const r = await ids('?bateriaMin=90');
    expect(r).toEqual(['P-001', 'P-002', 'P-003']);
  });

  it('[US-4] CA4 límite bateriaMin=0 devuelve todos los patinetes', async () => {
    expect(await ids('?bateriaMin=0')).toEqual(rango('P', 1, 20));
  });

  it('[US-4] CA5 filtros combinados con Y', async () => {
    expect(
      await ids('?tipo=PATINETE&estacionId=ST-01&soloDisponibles=true&bateriaMin=90'),
    ).toEqual(['P-001', 'P-002', 'P-003']);
  });

  it('[US-4] CA6 filtro por estación', async () => {
    expect(await ids('?estacionId=ST-07')).toEqual([
      'B-051', 'B-052', 'B-053', 'B-054', 'B-055', 'P-018',
    ]);
  });

  it('[US-4] CA7 soloDisponibles excluye el vehículo AVERIADO', async () => {
    const db = openSeededMemoryDb();
    expect(db.prepare("SELECT estado FROM vehiculos WHERE id = 'B-060'").get()).toEqual({ estado: 'AVERIADO' });
    expect(await ids('?tipo=BICI&estacionId=ST-08&soloDisponibles=true', db)).toEqual([
      'B-056', 'B-057', 'B-058', 'B-059',
    ]);
  });

  it('[US-4] CA8 sin soloDisponibles se incluye el vehículo AVERIADO', async () => {
    expect(await ids('?tipo=BICI&estacionId=ST-08')).toEqual([
      'B-056', 'B-057', 'B-058', 'B-059', 'B-060',
    ]);
  });

  it('[US-4] CA9 los vehículos salen ordenados por id', async () => {
    const r = await ids('');
    expect(r).toHaveLength(80);
    expect(r[0]).toBe('B-001');
    expect(r).toEqual([...rango('B', 1, 60), ...rango('P', 1, 20)]);
  });

  it('[US-4] CA10 los vehículos de una estación inactiva no se muestran', async () => {
    const db = openSeededMemoryDb();
    db.prepare("UPDATE vehiculos SET estacion_id = 'ST-09' WHERE id = 'B-001'").run();
    expect(db.prepare("SELECT activa FROM estaciones WHERE id = 'ST-09'").get()).toEqual({ activa: 0 });
    expect(await ids('?estacionId=ST-09', db)).toEqual([]);
  });

  it('[US-4] CA11 bateriaMin fuera de rango es un filtro inválido', async () => {
    const res = await buscar('?bateriaMin=101');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
    expect(typeof res.body.message).toBe('string');
  });

  it('[US-4] CA12 tipo desconocido es un filtro inválido', async () => {
    const res = await buscar('?tipo=MONOPATIN');
    expect(res.status).toBe(422);
    expect(res.body.code).toBe('FILTRO_INVALIDO');
    expect(typeof res.body.message).toBe('string');
  });
});

describe('US-5 batería baja', () => {
  async function ver(query: string) {
    const res = await buscar(query);
    expect(res.status).toBe(200);
    return res.body as { id: string; reservable: boolean; bateriaBaja: boolean }[];
  }

  it('[US-5] CA1 patinete con 19 % se muestra como no reservable', async () => {
    const r = await ver('?tipo=PATINETE&estacionId=ST-07');
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ id: 'P-018', reservable: false, bateriaBaja: true });
  });

  it('[US-5] CA2 patinete con 20 % sigue siendo reservable', async () => {
    const r = await ver('?tipo=PATINETE&estacionId=ST-06');
    expect(r.find((v) => v.id === 'P-017')).toMatchObject({ reservable: true, bateriaBaja: false });
  });

  it('[US-5] CA3 patinete con 5 % se muestra pese a la batería baja', async () => {
    const r = await ver('?tipo=PATINETE&estacionId=ST-08');
    expect(r.map((v) => v.id)).toEqual(['P-019', 'P-020']);
    for (const v of r) expect(v).toMatchObject({ reservable: false, bateriaBaja: true });
  });
});
