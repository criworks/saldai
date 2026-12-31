import { ANIOS_HACIA_ADELANTE, ANIOS_HACIA_ATRAS, aniosDisponibles } from '../anios'

test('la ventana va del más viejo al más nuevo y contiene al año de hoy', () => {
  const anios = aniosDisponibles(new Date(2026, 11, 31))

  expect(anios).toEqual([2021, 2022, 2023, 2024, 2025, 2026, 2027])
  expect(anios).toHaveLength(ANIOS_HACIA_ATRAS + ANIOS_HACIA_ADELANTE + 1)
})

// El año sale del calendario local, no de UTC: el 1 de enero a las 00:30 en
// Chile todavía es 31 de diciembre en UTC, y la ventana tiene que haber dado
// vuelta la página igual que el teléfono.
test('el año de hoy es el del calendario local', () => {
  expect(aniosDisponibles(new Date(2027, 0, 1))).toContain(2028)
})
