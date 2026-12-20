import { fireEvent, render } from '@testing-library/react-native'
import React from 'react'
import { CampoDeCategoria } from '../componentes/CampoDeCategoria'

const montar = (emoji = '\u{1F642}', nombre = '', extra = {}) => {
  const props = {
    emoji,
    nombre,
    onEmoji: jest.fn(),
    onNombre: jest.fn(),
    onConfirmar: jest.fn(),
    onCancelar: jest.fn(),
    ...extra,
  }
  return { ...props, ...render(<CampoDeCategoria {...props} />) }
}

test('el campo del emoji solo deja pasar emojis', () => {
  const { getByTestId, onEmoji } = montar()

  fireEvent.changeText(getByTestId('campo-de-categoria-emoji'), '🏠')

  expect(onEmoji).toHaveBeenCalledWith('🏠')
})

test('escribir una letra en el emoji deja el que había', () => {
  // Deja el campo quieto en vez de mostrar un error: el teclado del sistema no
  // se puede limitar a emojis, así que escribir una letra es lo normal. Y deja
  // el anterior en vez de vaciarlo, porque la categoría nunca va sin icono.
  const { getByTestId, onEmoji } = montar('\u{1F3E0}')

  fireEvent.changeText(getByTestId('campo-de-categoria-emoji'), 'casa')

  expect(onEmoji).toHaveBeenCalledWith('\u{1F3E0}')
})

test('de varios emojis se queda el último', () => {
  // El icono es uno, pero el teclado de emojis agrega al final: tocar un
  // segundo emoji deja los dos en el texto, y el que la persona eligió es el
  // último. Quedándose con el primero, el icono no cambiaba nunca.
  const { getByTestId, onEmoji } = montar()

  fireEvent.changeText(getByTestId('campo-de-categoria-emoji'), '🏠🛒🚌')

  expect(onEmoji).toHaveBeenCalledWith('🚌')
})

test('el nombre pasa tal cual, sin filtrar', () => {
  const { getByTestId, onNombre } = montar()

  fireEvent.changeText(getByTestId('campo-de-categoria-nombre'), 'Mascotas')

  expect(onNombre).toHaveBeenCalledWith('Mascotas')
})

test('el check del teclado confirma, desde los dos campos', () => {
  const { getByTestId, onConfirmar } = montar('🏠', 'Mascotas')

  fireEvent(getByTestId('campo-de-categoria-nombre'), 'submitEditing')
  fireEvent(getByTestId('campo-de-categoria-emoji'), 'submitEditing')

  expect(onConfirmar).toHaveBeenCalledTimes(2)
})

test('la "x" cancela y no confirma', () => {
  const { getByTestId, onCancelar, onConfirmar } = montar('🏠', 'Mascotas')

  fireEvent.press(getByTestId('campo-de-categoria-cancelar'))

  expect(onCancelar).toHaveBeenCalled()
  expect(onConfirmar).not.toHaveBeenCalled()
})

test('la "x" está desde el principio, con el campo vacío', () => {
  // Es lo que saca la fila recién abierta: si apareciera solo con texto, una
  // fila vacía no se podría cancelar.
  const { queryByTestId } = montar()

  expect(queryByTestId('campo-de-categoria-cancelar')).not.toBeNull()
})

test('sin nombre, el check no confirma', () => {
  // Una categoría sin nombre no se puede ni listar ni escribir en la captura.
  const { getByTestId, onConfirmar } = montar('🏠', '   ')

  fireEvent.press(getByTestId('campo-de-categoria-confirmar'))
  fireEvent(getByTestId('campo-de-categoria-nombre'), 'submitEditing')

  expect(onConfirmar).not.toHaveBeenCalled()
  expect(getByTestId('campo-de-categoria-confirmar').props.accessibilityState.disabled).toBe(true)
})

test('sobre una categoría que ya existe el botón es el tacho, no el check', () => {
  // Sin tocar nada no hay nada que guardar, y un botón de guardar que no
  // guarda nada deja al usuario sin saber si pasó algo.
  const onEliminar = jest.fn()
  const { getByTestId, queryByTestId } = montar('🏠', 'Básicos', { onEliminar })

  expect(queryByTestId('campo-de-categoria-confirmar')).toBeNull()
  fireEvent.press(getByTestId('campo-de-categoria-eliminar'))
  expect(onEliminar).toHaveBeenCalled()
})

test('con un cambio hecho, el tacho deja su lugar al check', () => {
  const { getByTestId, queryByTestId, onConfirmar } = montar('🏠', 'Esenciales', {
    onEliminar: jest.fn(),
    modificada: true,
  })

  expect(queryByTestId('campo-de-categoria-eliminar')).toBeNull()
  fireEvent.press(getByTestId('campo-de-categoria-confirmar'))
  expect(onConfirmar).toHaveBeenCalled()
})
