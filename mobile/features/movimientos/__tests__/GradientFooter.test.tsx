import type { MovimientosDelMes, Preferencias } from '@saldai/core'
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { DeviceEventEmitter, Text } from 'react-native'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import { fetchPreferencias } from '@/features/perfil/api'
import { fetchMovimientosPorMes } from '../api'
import { FilterProvider, useFilter } from '../FilterContext'
import { MovimientosProvider, useMovimientos } from '../MovimientosContext'
import { GradientFooter } from '../componentes/GradientFooter'

const movimientosMock = fetchMovimientosPorMes as jest.MockedFunction<typeof fetchMovimientosPorMes>
const preferenciasMock = fetchPreferencias as jest.MockedFunction<typeof fetchPreferencias>

const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const DEL_MES: MovimientosDelMes = {
  ok: true,
  cantidad: 2,
  total: 3000,
  totalFormateado: '$3.000',
  datos: [
    { id: '1', monto: 1000, monto_formateado: '$1.000', item: 'pan', categoria: 'Mercado', fecha: '2026-11-01', metodo: 'EF' },
    { id: '2', monto: 2000, monto_formateado: '$2.000', item: 'uber', categoria: 'Transporte', fecha: '2026-11-02', metodo: 'TC' },
  ],
}

const PREFERENCIAS = (activo: boolean, metodos = false): Preferencias => ({
  ok: true,
  errores: [],
  datos: {
    categorias: { habilitado: true, activo },
    metodos: { habilitado: true, activo: metodos },
    recurrencias: { habilitado: true, activo: true },
    zona: null,
  },
})

const navegar = jest.fn()
// El prefijo `mock` es lo que deja a la fábrica de `jest.mock` leerla.
const mockVolver = jest.fn()

// La flecha vuelve por el historial de rutas y no por el navegador: en un
// navegador de tabs `goBack()` lleva a la primera pestaña, no a la pantalla de
// la que se entró.
jest.mock('@/features/navegacion', () => ({ useVolver: () => mockVolver }))

/** Lo mínimo que el footer lee de las props de la tab bar. */
function propsDeTabBar(ruta: string) {
  return {
    state: { routeNames: [ruta], index: 0 },
    navigation: { navigate: navegar, goBack: jest.fn() },
  } as unknown as BottomTabBarProps
}

/** El estado del filtro y un botón para cambiar de mes, a la vista del test. */
function Sonda() {
  const { selectedCategory, selectedMetodo, setSelectedMetodo } = useFilter()
  const { setMes } = useMovimientos()
  return (
    <>
      <Text testID="elegida">{selectedCategory ?? 'ninguna'}</Text>
      <Text testID="metodo-elegido">{selectedMetodo ?? 'ninguno'}</Text>
      <Text testID="elegir-ef" onPress={() => setSelectedMetodo('EF')}>
        efectivo
      </Text>
      <Text testID="otro-mes" onPress={() => setMes(3)}>
        marzo
      </Text>
    </>
  )
}

function montar(ruta = 'index') {
  const cliente = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  })

  const envoltorio = ({ children }: { children: ReactNode }) => (
    <SafeAreaProvider initialMetrics={initialWindowMetrics ?? METRICAS}>
      <QueryClientProvider client={cliente}>
        <FilterProvider>
          <MovimientosProvider>
            {children}
            <Sonda />
          </MovimientosProvider>
        </FilterProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )

  return render(<GradientFooter {...propsDeTabBar(ruta)} />, { wrapper: envoltorio })
}

beforeEach(() => {
  jest.clearAllMocks()
  movimientosMock.mockResolvedValue(DEL_MES)
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true))
})

test('dibuja una burbuja por categoría que el mes tiene, y ninguna más', async () => {
  // Esta fila estuvo muerta: las categorías venían de un segundo estado que
  // nadie llenaba, así que nunca se dibujaba. Ahora salen de los movimientos.
  montar()

  await waitFor(() => expect(screen.getByLabelText('Mercado')).toBeTruthy())
  expect(screen.getByLabelText('Transporte')).toBeTruthy()
  expect(screen.queryByLabelText('Ocio')).toBeNull()
})

test('tocar una burbuja filtra, y volver a tocarla suelta el filtro', async () => {
  montar()
  const mercado = await screen.findByLabelText('Mercado')

  fireEvent.press(mercado)
  await waitFor(() => expect(screen.getByTestId('elegida')).toHaveTextContent('Mercado'))

  fireEvent.press(mercado)
  await waitFor(() => expect(screen.getByTestId('elegida')).toHaveTextContent('ninguna'))
})

test('cambiar de mes suelta el filtro', async () => {
  // Una categoría que el mes nuevo no tiene dejaría la lista vacía, y la
  // burbuja para soltar el filtro tampoco estaría.
  montar()
  fireEvent.press(await screen.findByLabelText('Mercado'))
  await waitFor(() => expect(screen.getByTestId('elegida')).toHaveTextContent('Mercado'))

  fireEvent.press(screen.getByTestId('otro-mes'))

  await waitFor(() => expect(screen.getByTestId('elegida')).toHaveTextContent('ninguna'))
})

test('el icono de desglose entra al primero disponible y vuelve al listado', async () => {
  montar()
  fireEvent.press(await screen.findByTestId('chip-desglose'))
  expect(navegar).toHaveBeenCalledWith('por-categoria')

  navegar.mockClear()
  montar('por-categoria')
  fireEvent.press(await screen.findByTestId('chip-desglose'))
  expect(navegar).toHaveBeenCalledWith('index')
})

test('con solo los métodos prendidos, el icono entra a su desglose', async () => {
  // El destino no es `por-categoria` fijo: con las categorías apagadas, esa
  // pantalla solo sabe decir que están apagadas.
  preferenciasMock.mockResolvedValue(PREFERENCIAS(false, true))
  montar()

  fireEvent.press(await screen.findByTestId('chip-desglose'))
  expect(navegar).toHaveBeenCalledWith('por-metodo')
})

test('en un desglose están los dos nombres, y el otro lleva al otro desglose', async () => {
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true, true))
  montar('por-categoria')

  expect(await screen.findByTestId('chip-por-categoria')).toBeTruthy()
  fireEvent.press(screen.getByTestId('chip-por-metodo'))
  expect(navegar).toHaveBeenCalledWith('por-metodo')
})

test('los nombres de los desgloses no están en el listado', async () => {
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true, true))
  montar()

  await waitFor(() => expect(screen.getByText('En curso')).toBeTruthy())
  expect(screen.queryByTestId('chip-por-categoria')).toBeNull()
  expect(screen.queryByTestId('chip-por-metodo')).toBeNull()
})

test('con un método filtrado, sus burbujas reemplazan a las de categoría', async () => {
  // Al método se llega desde su desglose: la burbuja está para soltarlo, que
  // sin ella dejaría el mes recortado sin nada que tocar.
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true, true))
  montar()
  await waitFor(() => expect(screen.getByLabelText('Mercado')).toBeTruthy())

  fireEvent.press(screen.getByTestId('elegir-ef'))

  await waitFor(() => expect(screen.getByTestId('filtro-metodo-EF')).toBeTruthy())
  expect(screen.queryByLabelText('Mercado')).toBeNull()

  fireEvent.press(screen.getByTestId('filtro-metodo-EF'))
  await waitFor(() => expect(screen.getByTestId('metodo-elegido')).toHaveTextContent('ninguno'))
  expect(screen.getByLabelText('Mercado')).toBeTruthy()
})

test('cambiar de mes suelta también el filtro de método', async () => {
  preferenciasMock.mockResolvedValue(PREFERENCIAS(true, true))
  montar()
  await waitFor(() => expect(screen.getByLabelText('Mercado')).toBeTruthy())
  fireEvent.press(screen.getByTestId('elegir-ef'))
  await waitFor(() => expect(screen.getByTestId('metodo-elegido')).toHaveTextContent('EF'))

  fireEvent.press(screen.getByTestId('otro-mes'))

  await waitFor(() => expect(screen.getByTestId('metodo-elegido')).toHaveTextContent('ninguno'))
})

test('con las dos funciones apagadas no hay burbujas ni icono de desglose', async () => {
  preferenciasMock.mockResolvedValue(PREFERENCIAS(false))
  montar()

  await waitFor(() => expect(screen.getByText('En curso')).toBeTruthy())
  expect(screen.queryByTestId('chip-desglose')).toBeNull()
  expect(screen.queryByLabelText('Mercado')).toBeNull()
})

test('en la lista de meses no está el icono de desglose', async () => {
  // El desglose sería de un mes que no se está mirando.
  montar('meses')

  await waitFor(() => expect(screen.getByText('En curso')).toBeTruthy())
  expect(screen.queryByTestId('chip-desglose')).toBeNull()
})

test('en una pantalla de ajuste no se muestra la fila de filtros', async () => {
  montar('zona-horaria')

  await waitFor(() => expect(screen.getByLabelText('Volver a configuraciones')).toBeTruthy())
  expect(screen.queryByText('En curso')).toBeNull()
  expect(screen.queryByTestId('chip-desglose')).toBeNull()
})

describe('en la vista de un movimiento', () => {
  test('la barra es volver, descartar y guardar, y los tres son del movimiento', async () => {
    montar('movimiento')
    await waitFor(() => expect(preferenciasMock).toHaveBeenCalled())

    // Nada de navegación de secciones: desde un movimiento lo único que tiene
    // sentido es resolverlo o salir.
    expect(screen.queryByText('En curso')).toBeNull()

    fireEvent.press(screen.getByLabelText('Volver sin guardar'))
    expect(mockVolver).toHaveBeenCalled()
  })

  test('el check y el tacho avisan a la pantalla, que es la que sabe qué significan', async () => {
    const guardar = jest.fn()
    const descartar = jest.fn()
    const unoDos = DeviceEventEmitter.addListener('guardarMovimiento', guardar)
    const otro = DeviceEventEmitter.addListener('descartarMovimiento', descartar)

    montar('movimiento')
    await waitFor(() => expect(preferenciasMock).toHaveBeenCalled())

    fireEvent.press(screen.getByTestId('guardar-movimiento'))
    fireEvent.press(screen.getByTestId('descartar-movimiento'))

    expect(guardar).toHaveBeenCalled()
    expect(descartar).toHaveBeenCalled()

    unoDos.remove()
    otro.remove()
  })
})
