# Glosario

Términos del dominio con su definición exacta. Fuente: la épica citada (manda sobre este resumen).
Usad los nombres en `código` tal cual: son contrato. Máximo una página.

| Término | Definición | Fuente |
|---|---|---|
| Estación | Punto fijo de recogida y devolución con `capacidad` docks. Solo se listan las `activa = true` | E0, E1 R1 |
| Dock / docks libres | Plaza de una estación. `docksLibres` = `capacidad` − vehículos presentes (`DISPONIBLE`, `RESERVADO`, `AVERIADO`; los `EN_USO` no) | E1 R2 |
| Disponibles | `bicisDisponibles` / `patinetesDisponibles`: solo vehículos en estado `DISPONIBLE` | E1 R3 |
| Semáforo | `VACIA` si no hay ningún `DISPONIBLE`; `LLENA` si `docksLibres = 0` (gana si se cumplen las dos); `NORMAL` en otro caso | E1 R4 |
| Batería baja | Patinete con batería **< 20 %**: se muestra con `reservable = false` y la marca "batería baja" | E1 R6 |
| Vehículo | `BICI` (`B-001`…) o `PATINETE` (`P-001`…, con batería) | E0 |
| Estados del vehículo | `DISPONIBLE` → `RESERVADO` → `EN_USO` → `DISPONIBLE`; `AVERIADO` lo gestiona E4 | E2 |
| Reserva | Bloqueo de un vehículo durante **10 min**; si no se desbloquea, caduca (`RESERVA_CADUCADA`) | E0, E2 R6 |
| Préstamo (viaje) | Del desbloqueo a la devolución; código `BC-XXXX`; pasa a `FINALIZADO` al devolver | E0, E2 R10 |
| Minutos | Duración real redondeada hacia arriba | E3 |
| Franja de servicio | Reservar y desbloquear solo de **07:00 a 22:00** (`FUERA_DE_SERVICIO`) | E2 R1 |
| Excedido | Préstamo de más de **4 h** (`excedido = true`) | E2 R12 |
| Tarifa bici | 30 min gratis; después 0,50 € por bloque de 15 min o fracción | E3 |
| Tarifa patinete | 0,50 € de desbloqueo + 0,15 € por minuto | E3 |
| Bono | `BONO_BASICO` (bici 60 min gratis) o `BONO_PLUS` (bici 60 min gratis, patinete −50 %); 30 días, `desde`–`hasta` incluidos | E3 |
| Tope diario | Máximo 6,00 € al día natural de la devolución en tarifas (el recargo no cuenta) | E3 R3 |
| Recargo / penalización | +5,00 € por préstamo excedido; 2 excedidos en 30 días bloquean 7 días | E3 R4, R5 |
| Incidencia | Avería reportada; `GRAVE` (`FRENOS`, `PINCHAZO`) pone el vehículo `AVERIADO`; `LEVE` no cambia el estado | E4 |
| Ciclo de incidencia | `ABIERTA` → `EN_REPARACION` → `RESUELTA`, sin saltos ni vuelta atrás | E4 R9 |
| Roles | `USUARIO` (u1–u3), `OPERARIO` (u4), `GESTOR` (u5); sin login, selector de usuario demo | E0 |
| Reloj | "Hora actual" inyectable (`now`), zona `Europe/Madrid` | E0 |
| Importes | En céntimos (enteros); se muestran en euros con coma decimal | E0 |
