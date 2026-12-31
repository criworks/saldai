/**
 * Los años que se pueden elegir en la vista de meses.
 *
 * La ventana sale del calendario y no de la base: no hay forma de preguntar
 * desde cuándo tiene movimientos un usuario —`/movimientos/anuales` responde
 * por un año a la vez— y agregarla obligaría a desplegar la API antes de poder
 * mirar esto en el teléfono. Un año sin movimientos no rompe nada: la vista
 * muestra doce ceros.
 *
 * Va un año hacia adelante porque una recurrencia propone más allá del 31 de
 * diciembre, y sin ese año el usuario no podría llegar a la fecha que la app
 * ya le está contando.
 */

/** Cuántos años para atrás se ofrecen, además del actual. */
export const ANIOS_HACIA_ATRAS = 5

/** Cuántos para adelante. */
export const ANIOS_HACIA_ADELANTE = 1

/**
 * Los años elegibles, del más viejo al más nuevo.
 *
 * El orden es el de una rueda de fechas —bajar en la lista es avanzar en el
 * tiempo— y es el mismo que usa el selector para dibujarlos.
 */
export function aniosDisponibles(hoy: Date = new Date()): number[] {
  const actual = hoy.getFullYear()
  const total = ANIOS_HACIA_ATRAS + ANIOS_HACIA_ADELANTE + 1
  return Array.from({ length: total }, (_, i) => actual - ANIOS_HACIA_ATRAS + i)
}
