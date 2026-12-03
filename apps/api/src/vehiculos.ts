import { Router } from 'express';
import { z } from 'zod';
import type { Db } from './db.js';
import { anotarBateria, filtrarVehiculos, type Vehiculo } from './domain/vehiculos.js';

const Filtros = z.object({
  tipo: z.enum(['BICI', 'PATINETE']).optional(),
  estacionId: z.string().min(1).optional(),
  soloDisponibles: z
    .enum(['true', 'false'])
    .transform((v) => v === 'true')
    .optional(),
  bateriaMin: z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .pipe(z.number().int().min(0).max(100))
    .optional(),
});

export function vehiculosRouter(db: Db): Router {
  const router = Router();

  router.get('/vehiculos', (req, res) => {
    const parsed = Filtros.safeParse(req.query);
    if (!parsed.success) {
      res.status(422).json({
        code: 'FILTRO_INVALIDO',
        message: 'Algún filtro de búsqueda no es válido',
      });
      return;
    }
    const filas = db
      .prepare('SELECT id, tipo, estacion_id, estado, bateria FROM vehiculos')
      .all() as {
      id: string;
      tipo: Vehiculo['tipo'];
      estacion_id: string | null;
      estado: Vehiculo['estado'];
      bateria: number | null;
    }[];
    const activas = new Set(
      (db.prepare('SELECT id FROM estaciones WHERE activa = 1').all() as { id: string }[]).map(
        (e) => e.id,
      ),
    );
    const vehiculos: Vehiculo[] = filas.map((f) => ({
      id: f.id,
      tipo: f.tipo,
      estacionId: f.estacion_id,
      estado: f.estado,
      bateria: f.bateria,
    }));
    res.json(filtrarVehiculos(vehiculos, activas, parsed.data).map(anotarBateria));
  });

  return router;
}
