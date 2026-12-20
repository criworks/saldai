import { fireEvent, render, screen } from '@testing-library/react-native'
import React, { useState } from 'react'

import { CategorySelector, estadoDeCategoria } from '../componentes/CategorySelector'

/**
 * Las categorías del usuario. El selector ya no conoce ninguna: el catálogo
 * fijo se deprecó, así que muestra exactamente lo que le pasan.
 */
const CATEGORIAS = [
  { id: '1', nombre: 'Transporte', emoji: '🚌', creada_en: '2026-01-01T00:00:00.000Z' },
  { id: '2', nombre: 'Mercado', emoji: '🛒', creada_en: '2026-01-02T00:00:00.000Z' },
  { id: '3', nombre: 'Ocio', emoji: '☕️', creada_en: '2026-01-03T00:00:00.000Z' },
]

/** El selector con el estado que en la pantalla vive en useMovimientoMutation. */
function ConEstado({
  inferida,
  categorias = CATEGORIAS,
}: {
  inferida: string
  categorias?: typeof CATEGORIAS
}) {
  const [elegida, setElegida] = useState('')
  return (
    <CategorySelector
      categorias={categorias}
      selectedCategory={elegida}
      inferredCategory={inferida}
      onSelectCategory={setElegida}
    />
  )
}

const seleccionada = (categoria: string) =>
  screen.getByTestId(`categoria-${categoria}`).props.accessibilityState?.selected

test('la categoría inferida se ve sugerida, no elegida', () => {
  expect(estadoDeCategoria('Transporte', '', 'Transporte')).toBe('sugerida')
  expect(estadoDeCategoria('Mercado', '', 'Transporte')).toBe('normal')
})

test('una vez que el usuario elige, la sugerencia deja de mostrarse', () => {
  expect(estadoDeCategoria('Ocio', 'Ocio', 'Transporte')).toBe('confirmada')
  expect(estadoDeCategoria('Transporte', 'Ocio', 'Transporte')).toBe('normal')
})

test('"Sin categoría" nunca se sugiere: no tiene burbuja', () => {
  render(<ConEstado inferida="Sin categoría" />)
  expect(screen.queryByLabelText(/sugerida/)).toBeNull()
})

test('un tap sobre la sugerida la confirma', () => {
  render(<ConEstado inferida="Transporte" />)
  expect(screen.getByLabelText('Transporte, sugerida')).toBeTruthy()
  expect(seleccionada('Transporte')).toBe(false)

  fireEvent.press(screen.getByLabelText('Transporte, sugerida'))

  expect(seleccionada('Transporte')).toBe(true)
  expect(screen.queryByLabelText(/sugerida/)).toBeNull()
})

test('tocar la confirmada la suelta y vuelve la sugerencia', () => {
  render(<ConEstado inferida="Transporte" />)
  fireEvent.press(screen.getByTestId('categoria-Ocio'))
  expect(seleccionada('Ocio')).toBe(true)

  fireEvent.press(screen.getByTestId('categoria-Ocio'))

  expect(seleccionada('Ocio')).toBe(false)
  expect(screen.getByLabelText('Transporte, sugerida')).toBeTruthy()
})

test('el botón + quita la elección', () => {
  render(<ConEstado inferida="Transporte" />)
  fireEvent.press(screen.getByTestId('categoria-Mercado'))
  fireEvent.press(screen.getByLabelText('Quitar categoría elegida'))

  expect(seleccionada('Mercado')).toBe(false)
  expect(screen.getByLabelText('Transporte, sugerida')).toBeTruthy()
})

test('cada burbuja lleva el emoji que el usuario le puso', () => {
  // No sale del catálogo: una categoría del usuario que se llame igual que una
  // de las viejas igual se dibuja con su propio icono.
  render(<ConEstado inferida="" />)

  expect(screen.getByTestId('categoria-Ocio')).toHaveTextContent('☕️')
  expect(screen.getByTestId('categoria-Transporte')).toHaveTextContent('🚌')
})

test('sin categorías creadas no hay ninguna burbuja', () => {
  // Es el estado con el que entra alguien que recién prendió la capacidad: no
  // hay nada que ofrecer, porque la app ya no trae categorías propias.
  render(<ConEstado inferida="" categorias={[]} />)

  expect(screen.queryByLabelText('Quitar categoría elegida')).toBeTruthy()
  expect(screen.queryByTestId('categoria-Ocio')).toBeNull()
})
