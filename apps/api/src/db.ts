import Database from 'better-sqlite3';

export type Db = Database.Database;

export function openDb(path: string): Db {
  const db = new Database(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS estaciones (
      id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      capacidad INTEGER NOT NULL CHECK (capacidad > 0),
      activa INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS vehiculos (
      id TEXT PRIMARY KEY,
      tipo TEXT NOT NULL,
      estacion_id TEXT REFERENCES estaciones(id),
      estado TEXT NOT NULL,
      bateria INTEGER
    );
  `);
  return db;
}

const ESTACIONES: [string, string, number, number, number, number, number, number][] = [
  // id, nombre, capacidad, primera bici, última bici, primer patinete, último patinete (0 = ninguno), activa
  ['ST-01', 'Ágora', 16, 1, 10, 1, 4, 1],
  ['ST-02', 'Biblioteca General', 14, 11, 18, 5, 7, 1],
  ['ST-03', 'ETSINF', 14, 19, 27, 8, 10, 1],
  ['ST-04', 'ETSID', 12, 28, 34, 11, 12, 1],
  ['ST-05', 'ETSA', 12, 35, 40, 13, 14, 1],
  ['ST-06', 'Área Deportiva', 16, 41, 50, 15, 17, 1],
  ['ST-07', 'CPI', 12, 51, 55, 18, 18, 1],
  ['ST-08', 'Acceso Camino de Vera', 16, 56, 60, 19, 20, 1],
  ['ST-09', 'Cubos (en obras)', 8, 0, 0, 0, 0, 0],
];

function bateria(n: number): number {
  if (n <= 16) return 100 - 4 * (n - 1);
  return { 17: 20, 18: 19, 19: 10, 20: 5 }[n] as number;
}

const pad = (n: number) => String(n).padStart(3, '0');

/** Datos semilla de E1 (idempotente: no hace nada si ya hay estaciones). */
export function seedE1(db: Db): void {
  const { n } = db.prepare('SELECT COUNT(*) AS n FROM estaciones').get() as { n: number };
  if (n > 0) return;
  const insE = db.prepare('INSERT INTO estaciones (id, nombre, capacidad, activa) VALUES (?, ?, ?, ?)');
  const insV = db.prepare(
    'INSERT INTO vehiculos (id, tipo, estacion_id, estado, bateria) VALUES (?, ?, ?, ?, ?)',
  );
  db.transaction(() => {
    for (const [id, nombre, cap, b0, b1, p0, p1, activa] of ESTACIONES) {
      insE.run(id, nombre, cap, activa);
      if (b0 > 0) {
        for (let b = b0; b <= b1; b++) {
          insV.run(`B-${pad(b)}`, 'BICI', id, b === 60 ? 'AVERIADO' : 'DISPONIBLE', null);
        }
      }
      if (p0 > 0) {
        for (let p = p0; p <= p1; p++) {
          insV.run(`P-${pad(p)}`, 'PATINETE', id, 'DISPONIBLE', bateria(p));
        }
      }
    }
  })();
}

export function openSeededMemoryDb(): Db {
  const db = openDb(':memory:');
  seedE1(db);
  return db;
}
