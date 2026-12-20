import { PortalHost } from '@rn-primitives/portal'
import type { CategoriasPropias, Preferencias, RespuestaDeCategoria } from '@saldai/core'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context'

import {
  crearCategoria,
  editarCategoria,
  eliminarCategoria,
  fetchCategorias,
} from '@/features/categorias/api'
import {
  olvidarCategoriaRecienCreada,
  useCategoriaRecienCreada,
} from '@/features/categorias'
import { fetchPreferencias, guardarPreferencias } from '@/features/perfil/api'
import CapacidadCategoriasScreen from '../capacidad-categorias'

// Los params de la ruta: con `nueva: '1'` se entró desde el `+` de la captura.
// Se cambia por test, así que es una variable y no un literal en el mock.
let mockParametros: Record<string, string> = {}

jest.mock('expo-router', () => ({
  useRouter: () => ({ navigate: jest.fn(), push: jest.fn(), back: jest.fn() }),
  useLocalSearchParams: () => mockParametros,
  // Fuera del navegador no hay foco: el efecto corre una vez al montar, que es
  // lo que pasa al volver a la pantalla del movimiento.
  useFocusEffect: (efecto: () => void | (() => void)) => {
    const React = require('react')
    React.useEffect(efecto, [])
  },
}))

const fetchCategoriasMock = fetchCategorias as jest.MockedFunction<typeof fetchCategorias>
const crearMock = crearCategoria as jest.MockedFunction<typeof crearCategoria>
const editarMock = editarCategoria as jest.MockedFunction<typeof editarCategoria>
const eliminarMock = eliminarCategoria as jest.MockedFunction<typeof eliminarCategoria>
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
      <QueryClientProvider client={cliente}>
        {children}
        {/* El diálogo de eliminar va por un Portal, así que necesita su host. */}
        <PortalHost />
      </QueryClientProvider>
    </SafeAreaProvider>
  )
  return render(<CapacidadCategoriasScreen />, { wrapper: envoltorio })
}

beforeEach(() => {
  jest.clearAllMocks()
  mockParametros = {}
  olvidarCategoriaRecienCreada()
  fetchPreferenciasMock.mockResolvedValue(preferencias(false))
  guardarMock.mockResolvedValue(preferencias(true))
  fetchCategoriasMock.mockResolvedValue(lista([]))
  editarMock.mockImplementation(
    async (id, categoria) =>
      ({
        ok: true,
        errores: [],
        datos: { id, creada_en: '2026-12-19T00:00:00Z', ...categoria },
      }) as RespuestaDeCategoria,
  )
  eliminarMock.mockResolvedValue(undefined)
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

test('sin nombre no se guarda, y la fila sigue abierta con lo escrito', async () => {
  // La app valida con lo mismo que valida la API: si mandara igual, el error
  // llegaría recién del servidor. El icono no puede faltar, porque tiene
  // default; el nombre sí.
  montar()

  await waitFor(() => expect(screen.getByTestId('nueva-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nueva-categoria'))

  fireEvent.changeText(screen.getByTestId('campo-de-categoria-emoji'), '💣')
  fireEvent(screen.getByTestId('campo-de-categoria-nombre'), 'submitEditing')

  expect(crearMock).not.toHaveBeenCalled()
  expect(screen.getByTestId('campo-de-categoria')).toBeTruthy()
  expect(screen.getByTestId('campo-de-categoria-emoji').props.value).toBe('💣')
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

// ── Editar una categoría que ya existe ─────────────────────────────────────

const GUARDADA = { id: '1', nombre: 'Básicos', emoji: '🏠', creada_en: '2026-12-01T00:00:00Z' }

function conUnaGuardada() {
  fetchCategoriasMock.mockResolvedValue(lista([GUARDADA]))
  return montar()
}

test('tocar una categoría guardada la abre en la misma fila, con tacho y sin check', async () => {
  // La fila que se edita es la misma fila: así confirmar no mueve nada de
  // lugar y no hay dos formas de escribir una categoría.
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))

  expect(screen.getByTestId('campo-de-categoria')).toBeTruthy()
  // Sin tocar nada no hay nada que guardar, así que el botón es el tacho.
  expect(screen.getByTestId('campo-de-categoria-eliminar')).toBeTruthy()
  expect(screen.queryByTestId('campo-de-categoria-confirmar')).toBeNull()
})

test('al cambiar algo, el tacho se convierte en check y guarda', async () => {
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Esenciales')

  expect(screen.queryByTestId('campo-de-categoria-eliminar')).toBeNull()
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))

  await waitFor(() =>
    expect(editarMock).toHaveBeenCalledWith('1', { nombre: 'Esenciales', emoji: '🏠' }),
  )
})

test('escribir y volver atrás deja el tacho donde estaba', async () => {
  // Se compara contra lo guardado y no contra "tocó una tecla": escribir una
  // letra y borrarla deja la categoría igual que antes.
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Básicoss')
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Básicos')

  expect(screen.getByTestId('campo-de-categoria-eliminar')).toBeTruthy()
})

test('con el nombre borrado no se guarda, y cancelar devuelve el que estaba', async () => {
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), '')

  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
  expect(editarMock).not.toHaveBeenCalled()

  // Lo escrito en la fila es una propuesta de cambio, no la categoría: cerrar
  // sin guardar no puede dejarla peor de lo que estaba.
  fireEvent.press(screen.getByTestId('campo-de-categoria-cancelar'))
  expect(screen.getByText('Básicos')).toBeTruthy()
  expect(screen.queryByTestId('campo-de-categoria')).toBeNull()
})

test('el tacho pregunta antes de borrar, y borra al confirmar', async () => {
  // Borrar no se deshace, así que pasa por el diálogo del design system.
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))
  fireEvent.press(screen.getByTestId('campo-de-categoria-eliminar'))

  expect(eliminarMock).not.toHaveBeenCalled()
  expect(screen.getByText('Eliminar categoría')).toBeTruthy()

  fireEvent.press(screen.getByText('Eliminar categoría'))
  await waitFor(() => expect(eliminarMock).toHaveBeenCalledWith('1'))
})

test('cancelar el diálogo no borra nada', async () => {
  conUnaGuardada()

  await waitFor(() => expect(screen.getByText('Básicos')).toBeTruthy())
  fireEvent.press(screen.getByText('Básicos'))
  fireEvent.press(screen.getByTestId('campo-de-categoria-eliminar'))
  // Cancelar es tocar fuera del diálogo: no hay un segundo botón.
  fireEvent.press(screen.getByTestId('modal-cancelar'))

  expect(eliminarMock).not.toHaveBeenCalled()
  expect(screen.getByTestId('campo-de-categoria')).toBeTruthy()
})

test('la categoría nueva nace con un emoji puesto, así que solo falta el nombre', async () => {
  // El icono tiene default y el nombre no: el único que puede faltar al
  // confirmar es el nombre.
  montar()

  await waitFor(() => expect(screen.getByTestId('nueva-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nueva-categoria'))

  expect(screen.getByTestId('campo-de-categoria-emoji').props.value).toBe('💸')
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
  expect(crearMock).not.toHaveBeenCalled()

  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Mascotas')
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
  await waitFor(() =>
    expect(crearMock).toHaveBeenCalledWith({ nombre: 'Mascotas', emoji: '💸' }),
  )
})

// ── Entrar desde el `+` de un movimiento ───────────────────────────────────

/** Lo que hace la pantalla del movimiento al volver al foco. */
function Receptor({ alVolver }: { alVolver: (nombre: string) => void }) {
  useCategoriaRecienCreada(alVolver)
  return null
}

test('con nueva=1 la fila se abre sola, que es a lo que se vino', async () => {
  mockParametros = { nueva: '1' }
  montar()

  // Sin tocar el `+` de la pantalla: el usuario ya lo tocó en la captura.
  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  expect(screen.getByTestId('campo-de-categoria-emoji').props.value).toBe('💸')
})

test('la categoría creada queda esperando al movimiento que volvió a medias', async () => {
  mockParametros = { nueva: '1' }
  montar()

  await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Mascotas')
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
  await waitFor(() => expect(crearMock).toHaveBeenCalled())

  const recibida = jest.fn()
  render(<Receptor alVolver={recibida} />)

  expect(recibida).toHaveBeenCalledWith('Mascotas')
})

test('entrando desde Capacidades, la creada no se le cuela a ningún movimiento', async () => {
  // Sin el param no hay movimiento esperando: dejarla siempre le cambiaría la
  // categoría al próximo que se escriba.
  montar()

  await waitFor(() => expect(screen.getByTestId('nueva-categoria')).toBeTruthy())
  fireEvent.press(screen.getByTestId('nueva-categoria'))
  fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), 'Mascotas')
  fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
  await waitFor(() => expect(crearMock).toHaveBeenCalled())

  const recibida = jest.fn()
  render(<Receptor alVolver={recibida} />)

  expect(recibida).not.toHaveBeenCalled()
})

test('solo vuelve la última, y una sola vez', async () => {
  mockParametros = { nueva: '1' }
  montar()

  for (const nombre of ['Mascotas', 'Viajes']) {
    await waitFor(() => expect(screen.getByTestId('campo-de-categoria')).toBeTruthy())
    fireEvent.changeText(screen.getByTestId('campo-de-categoria-nombre'), nombre)
    fireEvent.press(screen.getByTestId('campo-de-categoria-confirmar'))
    await waitFor(() => expect(crearMock).toHaveBeenCalledWith({ nombre, emoji: '💸' }))
    fireEvent.press(screen.getByTestId('nueva-categoria'))
  }

  const primera = jest.fn()
  render(<Receptor alVolver={primera} />)
  expect(primera).toHaveBeenCalledWith('Viajes')

  // El buzón queda vacío: si no, la próxima vez que se abra un movimiento le
  // aparecería elegida una categoría que no tiene nada que ver.
  const segunda = jest.fn()
  render(<Receptor alVolver={segunda} />)
  expect(segunda).not.toHaveBeenCalled()
})
