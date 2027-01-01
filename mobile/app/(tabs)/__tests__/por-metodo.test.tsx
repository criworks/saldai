import type { MovimientosDelMes, Preferencias } from '@saldai/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { Text } from 'react-native'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import { fetchMovimientosPorMes } from '@/features/movimientos/api'
import { FilterProvider, MovimientosProvider, useFilter } from '@/features/movimientos'
import { fetchPreferencias } from '@/features/perfil/api'
import PorMetodoScreen from '../por-metodo'

const mockNavegar = jest.fn()
jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: mockNavegar, push: mockNavegar }),
}))

const movimientosMock = fetchMovimientosPorMes as jest.MockedFunction<typeof fetchMovimientosPorMes>
const preferenciasMock = fetchPreferencias as jest.MockedFunction<typeof fetchPreferencias>

const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const DEL_MES: MovimientosDelMes = {
  ok: true,
  cantidad: 3,
  total: 6000,
  totalFormateado: '$6.000',
  datos: [
    { id: '1', monto: 1000, monto_formateado: '$1.000', item: 'pan', categoria: 'Mercado', fecha: '2026-11-01', metodo: 'EF' },
    { id: '2', monto: 2000, monto_formateado: '$2.000', item: 'uber', categoria: 'Transporte', fecha: '2026-11-02', metodo: 'TC' },
    { id: '3', monto: 3000, monto_formateado: '$3.000', item: 'feria', categoria: 'Mercado', fecha: '2026-11-03', metodo: 'EF' },
  ],
}

const PREFERENCIAS = (activo: boolean): Preferencias => ({
  ok: true,
  errores: [],
  datos: {
    categorias: { habilitado: true, activo: true },
    metodos: { habilitado: true, activo },
    recurrencias: { habilitado: true, activo: true },
    zona: null,
  },
})

/** Deja a la vista qué método quedó filtrado, que es lo que la pantalla hace. */
function Elegido() {
  const { selectedMetodo } = useFilter()
  return <Text testID="elegido">{selectedMetodo ?? 'ninguno'}</Text>
}

function montar() {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  const envoltorio = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? METRICAS}>
      <QueryClientProvider client={cliente}>
        <FilterProvider>
          <MovimientosProvider>
            {children}
            <Elegido />
          </MovimientosProvider>
        </FilterProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )

  return render(<PorMetodoScreen />, { wrapper: envoltorio })
}

beforeEach(() => {
  jest.clearAllMocks()
  movimientosMock.mockResolvedValue(DEL_MES)
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true))
})

test('suma los movimientos del mes por método de pago', async () => {
  // Efectivo son dos movimientos de 1.000 y 3.000; tarjeta uno de 2.000.
  montar()

  await waitFor(() => expect(screen.getByText('$4.000')).toBeTruthy())
  expect(screen.getByText('$2.000')).toBeTruthy()
  expect(screen.getByTestId('metodo-EF')).toBeTruthy()
  expect(screen.getByTestId('metodo-TC')).toBeTruthy()
})

test('un método que el mes no tiene no deja una fila en cero', async () => {
  movimientosMock.mockResolvedValue({
    ...DEL_MES,
    datos: DEL_MES.datos.filter((m) => m.metodo === 'EF'),
  })
  montar()

  await waitFor(() => expect(screen.getByTestId('metodo-EF')).toBeTruthy())
  expect(screen.queryByTestId('metodo-TC')).toBeNull()
})

test('tocar un método deja el listado filtrado por él', async () => {
  montar()
  await waitFor(() => expect(screen.getByTestId('metodo-TC')).toBeTruthy())

  fireEvent.press(screen.getByTestId('metodo-TC'))

  await waitFor(() => expect(screen.getByTestId('elegido')).toHaveTextContent('TC'))
  expect(mockNavegar).toHaveBeenCalledWith('/')
})

test('un mes sin movimientos lo dice', async () => {
  movimientosMock.mockResolvedValue({ ok: true, cantidad: 0, total: 0, totalFormateado: '$0', datos: [] })
  montar()

  await waitFor(() => expect(screen.getByText('No hay movimientos este mes')).toBeTruthy())
})

test('con los métodos apagados dice dónde prenderlos', async () => {
  preferenciasMock.mockResolvedValue(PREFERENCIAS(false))
  montar()

  await waitFor(() =>
    expect(screen.getByText('Los métodos de pago están apagados. Se prenden en Configuraciones.')).toBeTruthy(),
  )
  expect(screen.queryByTestId('metodo-EF')).toBeNull()
})
