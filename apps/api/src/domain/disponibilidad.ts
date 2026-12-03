export type EstadoVehiculo = 'DISPONIBLE' | 'RESERVADO' | 'EN_USO' | 'AVERIADO';
export type TipoVehiculo = 'BICI' | 'PATINETE';
export type Semaforo = 'VACIA' | 'LLENA' | 'NORMAL';

export interface VehiculoEstacion {
  tipo: TipoVehiculo;
  estado: EstadoVehiculo;
}

export interface Disponibilidad {
  bicisDisponibles: number;
  patinetesDisponibles: number;
  docksLibres: number;
  semaforo: Semaforo;
}

/** E1 R2, R3, R4. Función pura. */
export function calcularDisponibilidad(
  capacidad: number,
  vehiculos: VehiculoEstacion[],
): Disponibilidad {
  let bicisDisponibles = 0;
  let patinetesDisponibles = 0;
  let presentes = 0;
  for (const v of vehiculos) {
    if (v.estado === 'EN_USO') continue;
    presentes += 1;
    if (v.estado === 'DISPONIBLE') {
      if (v.tipo === 'BICI') bicisDisponibles += 1;
      else patinetesDisponibles += 1;
    }
  }
  const docksLibres = capacidad - presentes;
  const semaforo: Semaforo =
    docksLibres === 0
      ? 'LLENA'
      : bicisDisponibles + patinetesDisponibles === 0
        ? 'VACIA'
        : 'NORMAL';
  return { bicisDisponibles, patinetesDisponibles, docksLibres, semaforo };
}
