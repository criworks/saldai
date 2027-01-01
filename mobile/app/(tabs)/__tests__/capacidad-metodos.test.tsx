import { PortalHost } from '@rn-primitives/portal'
import type { MetodosPropios, Preferencias, RespuestaDeMetodo } from '@saldai/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import {
  crearMetodo,
  editarMetodo,
  eliminarMetodo,
  fetchMetodos,
  sembrarMetodos,
} from '@/features/metodos/api'
import { fetchPreferencias, guardarPreferencias } from '@/features/perfil/api'
import CapacidadMetodosScreen from '../capacidad-metodos'

jest.mock('expo-router', () => ({ useRouter: () => ({ navigate: jest.fn(), push: jest.fn() }) }))

const fetchMetodosMock = fetchMetodos as jest.MockedFunction<typeof fetchMetodos>
const crearMock = crearMetodo as jest.MockedFunction<typeof crearMetodo>
const editarMock = editarMetodo as jest.MockedFunction<typeof editarMetodo>
const eliminarMock = eliminarMetodo as jest.MockedFunction<typeof eliminarMetodo>
const sembrarMock = sembrarMetodos as jest.MockedFunction<typeof sembrarMetodos>
const fetchPreferenciasMock = fetchPreferencias as jest.MockedFunction<typeof fetchPreferencias>
const guardarMock = guardarPreferencias as jest.MockedFunction<typeof guardarPreferencias>

const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const preferencias = (metodosActivo: boolean): Preferencias => ({
  ok: true,
  errores: [],
  datos: {
    categorias: { habilitado: true, activo: false },
    metodos: { habilitado: true, activo: metodosActivo },
    recurrencias: { habilitado: true, activo: true },
    zona: null,
  },
})

const lista = (datos: MetodosPropios['datos']): MetodosPropios => ({
  ok: true,
  errores: [],
  datos,
})

const LOS_DOS = [
  { id: '1', codigo: 'EF', nombre: 'Efectivo', creado_en: '2027-01-01T00:00:00Z' },
  { id: '2', codigo: 'TC', nombre: 'Tarjeta de crédito', creado_en: '2027-01-01T00:00:01Z' },
]

function montar() {
  const cliente = new QueryClient({
    defaultOptions: {
      queries: { retry: false, gcTime: Infinity },
      mutations: { retry: false, gcTime: Infinity },
    },
  })
  const envoltorio = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? METRICAS}>
      <QueryClientProvider client={cliente}>
        {children}
        {/* El diálogo de eliminar va por un Portal, así que necesita su host. */}
        <PortalHost />
      </QueryClientProvider>
    </SafeAreaProvider>
  )
  return render(<CapacidadMetodosScreen />, { wrapper: envoltorio })
}

beforeEach(() => {
  jest.clearAllMocks()
  fetchPreferenciasMock.mockResolvedValue(preferencias(false))
  guardarMock.mockResolvedValue(preferencias(true))
  fetchMetodosMock.mockResolvedValue(lista([]))
  sembrarMock.mockResolvedValue(lista(LOS_DOS))
  eliminarMock.mockResolvedValue(undefined)
  crearMock.mockImplementation(
    async (metodo) =>
      ({
        ok: true,
        errores: [],
        datos: { id: 'met-1', creado_en: '2027-01-01T00:00:00Z', ...metodo },
      }) as RespuestaDeMetodo,
  )
  editarMock.mockImplementation(
    async (id, metodo) =>
      ({
        ok: true,
        errores: [],
        datos: { id, creado_en: '2027-01-01T00:00:00Z', ...metodo },
      }) as RespuestaDeMetodo,
  )
})

test('sin ningún método muestra para qué sirven y cómo crear el primero', async () => {
  montar()

  await waitFor(() =>
    expect(screen.getByText('Separa tus gastos según con qué los pagaste.')).toBeTruthy(),
  )
  expect(screen.getByTestId('nuevo-metodo-vacio')).toBeTruthy()
})

test('lista los métodos con su burbuja de dos caracteres', async () => {
  fetchMetodosMock.mockResolvedValue(lista(LOS_DOS))
  montar()

  await waitFor(() => expect(screen.getByText('Efectivo')).toBeTruthy())
  expect(screen.getByText('Tarjeta de crédito')).toBeTruthy()
  // La burbuja es lo que se escribe al capturar y lo que guarda el movimiento.
  expect(screen.getByText('EF')).toBeTruthy()
  expect(screen.getByText('TC')).toBeTruthy()
  expect(screen.queryByText('Separa tus gastos según con qué los pagaste.')).toBeNull()
})

test('crear manda el código en mayúsculas y el nombre normalizado', async () => {
  montar()

  await waitFor(() => expect(screen.getByTestId('nuevo-metodo')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nuevo-metodo'))

  fireEvent.changeText(screen.getByTestId('campo-de-metodo-codigo'), 'g6')
  fireEvent.changeText(screen.getByTestId('campo-de-metodo-nombre'), '  Global   66 ')
  fireEvent(screen.getByTestId('campo-de-metodo-nombre'), 'submitEditing')

  await waitFor(() =>
    expect(crearMock).toHaveBeenCalledWith({ codigo: 'G6', nombre: 'Global 66' }),
  )
  await waitFor(() => expect(screen.queryByTestId('campo-de-metodo')).toBeNull())
})

test('el campo del código descarta lo que la base no acepta y corta en dos', async () => {
  montar()
  await waitFor(() => expect(screen.getByTestId('nuevo-metodo')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nuevo-metodo'))

  const codigo = screen.getByTestId('campo-de-metodo-codigo')
  fireEvent.changeText(codigo, 'e-f3')

  // Se queda con 'EF': el guion choca con los delimitadores de la línea de
  // captura, y el tercer carácter no entra en el círculo.
  expect(codigo.props.value).toBe('EF')
})

test('sin los dos caracteres no se guarda, aunque haya nombre', async () => {
  // La app valida con lo mismo que valida la API: si mandara igual, el error
  // llegaría recién del servidor.
  montar()
  await waitFor(() => expect(screen.getByTestId('nuevo-metodo')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nuevo-metodo'))

  fireEvent.changeText(screen.getByTestId('campo-de-metodo-codigo'), 'E')
  fireEvent.changeText(screen.getByTestId('campo-de-metodo-nombre'), 'Efectivo')
  fireEvent(screen.getByTestId('campo-de-metodo-nombre'), 'submitEditing')

  expect(crearMock).not.toHaveBeenCalled()
  expect(screen.getByTestId('campo-de-metodo')).toBeTruthy()
})

test('prender la capacidad crea EF y TC, y apagarla no', async () => {
  montar()
  await waitFor(() => expect(screen.getByTestId('switch-Métodos de pago')).toBeTruthy())

  fireEvent(screen.getByTestId('switch-Métodos de pago'), 'valueChange', true)

  await waitFor(() => expect(guardarMock).toHaveBeenCalledWith({ metodosActivo: true }))
  await waitFor(() => expect(sembrarMock).toHaveBeenCalled())

  sembrarMock.mockClear()
  fireEvent(screen.getByTestId('switch-Métodos de pago'), 'valueChange', false)
  await waitFor(() => expect(guardarMock).toHaveBeenCalledWith({ metodosActivo: false }))
  expect(sembrarMock).not.toHaveBeenCalled()
})

test('se puede agregar con la capacidad apagada', async () => {
  // Armar la lista es trabajo previo a prenderla: pedir que se prenda para
  // poder prepararla obliga a mostrarse una función a medio configurar.
  montar()

  await waitFor(() => expect(screen.getByTestId('nuevo-metodo')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nuevo-metodo'))
  expect(screen.getByTestId('campo-de-metodo')).toBeTruthy()
})

test('tocar un método guardado lo abre en la misma fila, con tacho y sin check', async () => {
  fetchMetodosMock.mockResolvedValue(lista(LOS_DOS))
  montar()

  await waitFor(() => expect(screen.getByTestId('metodo-EF')).toBeTruthy())
  fireEvent.press(screen.getByLabelText('Editar Efectivo'))

  expect(screen.getByTestId('campo-de-metodo-eliminar')).toBeTruthy()
  expect(screen.queryByTestId('campo-de-metodo-confirmar')).toBeNull()
})

test('al cambiar el nombre, el tacho se convierte en check y guarda', async () => {
  fetchMetodosMock.mockResolvedValue(lista(LOS_DOS))
  montar()

  await waitFor(() => expect(screen.getByTestId('metodo-EF')).toBeTruthy())
  fireEvent.press(screen.getByLabelText('Editar Efectivo'))
  fireEvent.changeText(screen.getByTestId('campo-de-metodo-nombre'), 'Efectivo común')

  fireEvent.press(screen.getByTestId('campo-de-metodo-confirmar'))

  await waitFor(() =>
    expect(editarMock).toHaveBeenCalledWith('1', { codigo: 'EF', nombre: 'Efectivo común' }),
  )
})

test('el tacho pregunta antes de borrar, y dice que los movimientos quedan', async () => {
  fetchMetodosMock.mockResolvedValue(lista(LOS_DOS))
  montar()

  await waitFor(() => expect(screen.getByTestId('metodo-EF')).toBeTruthy())
  fireEvent.press(screen.getByLabelText('Editar Efectivo'))
  fireEvent.press(screen.getByTestId('campo-de-metodo-eliminar'))

  await waitFor(() => expect(screen.getByText(/Tus movimientos no se borran/)).toBeTruthy())
  expect(eliminarMock).not.toHaveBeenCalled()

  fireEvent.press(screen.getByText('Eliminar método'))
  await waitFor(() => expect(eliminarMock).toHaveBeenCalledWith('1'))
})
