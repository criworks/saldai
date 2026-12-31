import { PortalHost } from '@rn-primitives/portal'
import type { CategoriasPropias, RespuestaDeCategoria } from '@saldai/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { crearCategoria, fetchCategorias } from '../api'
import { ModalDeCategorias } from '../componentes/ModalDeCategorias'

/**
 * Medidas a mano y no `initialWindowMetrics`, que en los tests viene en `null`:
 * sin métricas iniciales el provider no dibuja a sus hijos hasta medir, y el
 * árbol queda vacío. El inset de abajo es el de un Android con gestos.
 */
const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const fetchCategoriasMock = fetchCategorias as jest.MockedFunction<typeof fetchCategorias>
const crearMock = crearCategoria as jest.MockedFunction<typeof crearCategoria>

const lista = (datos: CategoriasPropias['datos']): CategoriasPropias => ({
  ok: true,
  errores: [],
  datos,
})

const GUARDADAS = [
  { id: '1', nombre: 'Mercado', emoji: '🛒', creada_en: '2026-12-01T00:00:00Z' },
  { id: '2', nombre: 'Gatos', emoji: '🐈', creada_en: '2026-12-02T00:00:00Z' },
]

beforeEach(() => {
  jest.clearAllMocks()
  fetchCategoriasMock.mockResolvedValue(lista(GUARDADAS))
  crearMock.mockImplementation(
    async (categoria) =>
      ({
        ok: true,
        errores: [],
        datos: { id: 'nueva', creada_en: '2026-12-20T00:00:00Z', ...categoria },
      }) as RespuestaDeCategoria,
  )
})

function montar() {
  const cliente = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  })
  const onCerrar = jest.fn()
  const onCreada = jest.fn()
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={cliente}>
      <SafeAreaProvider initialMetrics={METRICAS}>
        {children}
        {/* El modal va por un Portal, así que necesita su host. */}
        <PortalHost />
      </SafeAreaProvider>
    </QueryClientProvider>
  )
  const vista = render(
    <ModalDeCategorias visible onCerrar={onCerrar} onCreada={onCreada} />,
    { wrapper: envoltorio },
  )
  return { ...vista, onCerrar, onCreada }
}

test('sube con la fila lista para escribir, que es a lo que se abre', async () => {
  montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  expect(screen.getByTestId('campo-de-categoria-emoji').props.value).toBe('💸')
  expect(screen.getByTestId('campo-de-categoria-nombre').props.value).toBe('')
})

test('no lista las que ya existen: solo el título y la fila nueva', async () => {
  // La hoja tapa el movimiento que se está escribiendo, así que es lo más baja
  // posible. Ver, editar y borrar las que ya están es cosa de la vista
  // completa, donde no hay nada abajo que tapar.
  montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  expect(screen.getByText('Nueva categoría')).toBeTruthy()
  expect(screen.queryByText('Mercado')).toBeNull()
  expect(screen.queryByText('Gatos')).toBeNull()
  expect(screen.queryByTestId('campo-de-categoria-eliminar')).toBeNull()
})

test('confirmar la crea, la devuelve elegida y cierra', async () => {
  const { onCerrar, onCreada } = montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), '  Mascotas ')
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))

  // El nombre va normalizado, con lo mismo que valida la API.
  await waitFor(() => expect(crearMock).toHaveBeenCalledWith({ nombre: 'Mascotas', emoji: '💸' }))
  await waitFor(() => expect(onCreada).toHaveBeenCalledWith('Mascotas'))
  expect(onCerrar).toHaveBeenCalled()
})

test('sin nombre no crea nada y el modal sigue abierto', async () => {
  const { onCerrar, onCreada } = montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))

  expect(crearMock).not.toHaveBeenCalled()
  expect(onCreada).not.toHaveBeenCalled()
  expect(onCerrar).not.toHaveBeenCalled()
})

test('la "x" cierra sin crear, y tocar fuera también', async () => {
  const { onCerrar, onCreada } = montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Mascotas')
  fireEvent.press(screen.getByTestId('campo-de-categoria-cancelar'))

  expect(crearMock).not.toHaveBeenCalled()
  expect(onCreada).not.toHaveBeenCalled()
  expect(onCerrar).toHaveBeenCalled()

  fireEvent.press(screen.getByTestId('modal-cancelar'))
  expect(onCerrar).toHaveBeenCalledTimes(2)
})

test('lo escrito y descartado no reaparece al volver a abrir', async () => {
  // Lo que no se confirmó no es una categoría: el modal no puede subir con el
  // nombre a medias de la vez anterior ya escrito.
  const { onCerrar, rerender } = montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Mascotas')
  fireEvent.press(screen.getByTestId('campo-de-categoria-cancelar'))

  rerender(
    <ModalDeCategorias visible onCerrar={onCerrar} onCreada={jest.fn()} />,
  )

  expect(screen.getByTestId('campo-de-categoria-nombre').props.value).toBe('')
})
