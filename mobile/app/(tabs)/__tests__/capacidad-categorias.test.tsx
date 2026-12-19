import type { CategoriasPropias, Preferencias, RespuestaDeCategoria } from '@saldai/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import { crearCategoria, fetchCategorias } from '@/features/categorias/api'
import { fetchPreferencias, guardarPreferencias } from '@/features/perfil/api'
import CapacidadCategoriasScreen from '../capacidad-categorias'

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn(), push: jest.fn() }) }))

const fetchCategoriasMock = fetchCategorias as jest.MockedFunction<typeof fetchCategorias>
const crearMock = crearCategoria as jest.MockedFunction<typeof crearCategoria>
const fetchPreferenciasMock = fetchPreferencias as jest.MockedFunction<typeof fetchPreferencias>
const guardarMock = guardarPreferencias as jest.MockedFunction<typeof guardarPreferencias>

const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const preferencias = (categoriasActivo: boolean): Preferencias => ({
  ok: true,
  errores: [],
  datos: {
    categorias: { habilitado: true, activo: categoriasActivo },
    metodos: { habilitado: true, activo: false },
    recurrencias: { habilitado: true, activo: true },
    zona: null,
  },
})

const lista = (datos: CategoriasPropias['datos']): CategoriasPropias => ({
  ok: true,
  errores: [],
  datos,
})

function montar() {
  const cliente = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  })
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? METRICAS}>
      <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
    </SafeAreaProvider>
  )
  return render(<CapacidadCategoriasScreen />, { wrapper: envoltorio })
}

beforeEach(() => {
  jest.clearAllMocks()
  fetchPreferenciasMock.mockResolvedValue(preferencias(false))
  guardarMock.mockResolvedValue(preferencias(true))
  fetchCategoriasMock.mockResolvedValue(lista([]))
  crearMock.mockImplementation(
    async (categoria) =>
      ({
        ok: true,
        errores: [],
        datos: { id: 'cat-1', creada_en: '2026-12-19T00:00:00Z', ...categoria },
      }) as RespuestaDeCategoria,
  )
})

test('sin ninguna categoría muestra para qué sirven y cómo crear la primera', async () => {
  // Una pantalla con un "+" y nada más no dice qué se gana apretándolo.
  montar()

  await waitFor(() =>
    expect(screen.getByText('Organiza tus gastos en diferentes categorías.')).toBeTruthy(),
  )
  expect(screen.getByTestId('nueva-categoria-vacia')).toBeTruthy()
})

test('lista las categorías del usuario y esconde la vista vacía', async () => {
  fetchCategoriasMock.mockResolvedValue(
    lista([
      { id: '1', nombre: 'Básicos', emoji: '🏠', creada_en: '2026-12-01T00:00:00Z' },
      { id: '2', nombre: 'Innecesario', emoji: '💣', creada_en: '2026-12-02T00:00:00Z' },
    ]),
  )
  montar()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  expect(screen.getByText('Innecesario')).toBeTruthy()
  expect(screen.queryByText('Organiza tus gastos en diferentes categorías.')).toBeNull()
})

test('crear una categoría manda el nombre normalizado y cierra la fila', async () => {
  montar()

  await waitFor(() => expect(screen.getByTestId('nueva-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nueva-categoria'))

  fireEvent.changeText(screen.getByTestId('campo-de-categoria-emoji'), '💣')
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), '  Innecesario  ')
  fireEvent(screen.getByTestId('campo-de-categoria-nombre'), 'submitEditing')

  // Normalizado: el único de la base es sobre el nombre guardado, así que
  // "Innecesario " y "Innecesario" entrarían las dos.
  await waitFor(() =>
    expect(crearMock).toHaveBeenCalledWith({ nombre: 'Innecesario', emoji: '💣' }),
  )
  await waitFor(() => expect(screen.queryByTestId('campo-de-categoria')).toBeNull())
})

test('sin emoji no se guarda, aunque haya nombre', async () => {
  // La app valida con lo mismo que valida la API: si mandara igual, el error
  // llegaría recién del servidor.
  montar()

  await waitFor(() => expect(screen.getByTestId('nueva-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nueva-categoria'))

  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Innecesario')
  fireEvent(screen.getByTestId('campo-de-categoria-nombre'), 'submitEditing')

  expect(crearMock).not.toHaveBeenCalled()
  // Y la fila sigue abierta, con lo escrito donde estaba.
  expect(screen.getByTestId('campo-de-categoria')).toBeTruthy()
})

test('se puede agregar con la capacidad apagada', async () => {
  // Armar la lista es trabajo previo a prender la capacidad: pedir que se
  // prenda para poder prepararla obliga a mostrarse algo a medio configurar.
  montar()

  await waitFor(() =>
    expect(screen.getByTestId('switch-Categorías').props.accessibilityState.checked).toBe(false),
  )
  expect(screen.getByTestId('nueva-categoria')).toBeTruthy()
  fireEvent.press(screen.getByTestId('nueva-categoria'))
  expect(screen.getByTestId('campo-de-categoria')).toBeTruthy()
})

test('el switch de la pantalla prende la capacidad', async () => {
  montar()

  await waitFor(() => expect(screen.getByTestId('switch-Categorías')).toBeTruthy())
  fireEvent(screen.getByTestId('switch-Categorías'), 'valueChange', true)

  await waitFor(() => expect(guardarMock).toHaveBeenCalledWith({ categoriasActivo: true }))
})
