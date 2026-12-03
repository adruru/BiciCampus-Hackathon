import type { EstadoVehiculo, TipoVehiculo } from './disponibilidad.js';

export interface Vehiculo {
  id: string;
  tipo: TipoVehiculo;
  estacionId: string | null;
  estado: EstadoVehiculo;
  bateria: number | null;
}

export interface FiltrosVehiculos {
  tipo?: TipoVehiculo;
  estacionId?: string;
  soloDisponibles?: boolean;
  bateriaMin?: number;
}

/**
 * Filtra vehículos combinando los filtros con Y. Los vehículos con estación
 * deben pertenecer a una estación activa (`estacionesActivas`); los EN_USO sin
 * estación se mantienen. Con `bateriaMin` solo salen patinetes. Orden por id.
 */
export function filtrarVehiculos(
  vehiculos: Vehiculo[],
  estacionesActivas: ReadonlySet<string>,
  f: FiltrosVehiculos,
): Vehiculo[] {
  return vehiculos
    .filter((v) => v.estacionId === null || estacionesActivas.has(v.estacionId))
    .filter((v) => f.tipo === undefined || v.tipo === f.tipo)
    .filter((v) => f.estacionId === undefined || v.estacionId === f.estacionId)
    .filter((v) => !f.soloDisponibles || v.estado === 'DISPONIBLE')
    .filter(
      (v) =>
        f.bateriaMin === undefined ||
        (v.tipo === 'PATINETE' && v.bateria !== null && v.bateria >= f.bateriaMin),
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
