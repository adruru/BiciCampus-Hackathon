import { Router } from 'express';
import { z } from 'zod';
import type { Db } from './db.js';
import {
  calcularDisponibilidad,
  type EstadoVehiculo,
  type TipoVehiculo,
} from './domain/disponibilidad.js';

const EstacionRespuesta = z.object({
  id: z.string(),
  nombre: z.string(),
  capacidad: z.number().int(),
  bicisDisponibles: z.number().int(),
  patinetesDisponibles: z.number().int(),
  docksLibres: z.number().int(),
  semaforo: z.enum(['VACIA', 'LLENA', 'NORMAL']),
});

export function estacionesRouter(db: Db): Router {
  const router = Router();
  const collator = new Intl.Collator('es');

  router.get('/estaciones', (_req, res) => {
    const estaciones = db
      .prepare('SELECT id, nombre, capacidad FROM estaciones WHERE activa = 1')
      .all() as { id: string; nombre: string; capacidad: number }[];
    const vehiculos = db
      .prepare('SELECT estacion_id, tipo, estado FROM vehiculos WHERE estacion_id IS NOT NULL')
      .all() as { estacion_id: string; tipo: TipoVehiculo; estado: EstadoVehiculo }[];

    const lista = estaciones
      .map((e) =>
        EstacionRespuesta.parse({
          ...e,
          ...calcularDisponibilidad(
            e.capacidad,
            vehiculos.filter((v) => v.estacion_id === e.id),
          ),
        }),
      )
      .sort((a, b) => collator.compare(a.nombre, b.nombre));
    res.json(lista);
  });

  return router;
}
