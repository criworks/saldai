import { fireEvent, render, screen } from '@testing-library/react-native'
import React from 'react'
import { Pressable, Text } from 'react-native'

import { HistorialDeRutas, useVolver } from '../HistorialDeRutas'

const mockReemplazar = jest.fn()
// El prefijo `mock` es lo que deja a la fábrica de `jest.mock` leerla.
let mockRuta = '/'
jest.mock('expo-router', () => ({
  router: { replace: (ruta: string) => mockReemplazar(ruta) },
  usePathname: () => mockRuta,
}))

function BotonDeVolver() {
  const volver = useVolver()
  return (
    <Pressable onPress={volver} testID="volver">
      <Text>Volver</Text>
    </Pressable>
  )
}

/** Camina las rutas en orden y deja montada la última. */
function recorrer(rutas: string[]) {
  mockRuta = rutas[0]
  const vista = render(
    <HistorialDeRutas>
      <BotonDeVolver />
    </HistorialDeRutas>,
  )
  for (const ruta of rutas.slice(1)) {
    mockRuta = ruta
    vista.rerender(
      <HistorialDeRutas>
        <BotonDeVolver />
      </HistorialDeRutas>,
    )
  }
  return vista
}

beforeEach(() => {
  jest.clearAllMocks()
  mockRuta = '/'
})

test('volver lleva a la pantalla anterior, no a la primera', () => {
  // El caso que lo motivó: entrar a Recurrencias desde Capacidades, abrir una y
  // salir. Con el `goBack()` del navegador de tabs esto terminaba en el listado
  // del mes, que es la primera pestaña.
  recorrer(['/', '/capacidades', '/recurrencias', '/recurrencia'])

  fireEvent.press(screen.getByTestId('volver'))

  expect(mockReemplazar).toHaveBeenCalledWith('/recurrencias')
})

test('volver dos veces sigue el camino hacia atrás', () => {
  const vista = recorrer(['/', '/capacidades', '/recurrencias'])

  fireEvent.press(screen.getByTestId('volver'))
  expect(mockReemplazar).toHaveBeenCalledWith('/capacidades')

  // La app ya está en la ruta a la que volvió, y eso no vuelve a apilarla.
  mockRuta = '/capacidades'
  vista.rerender(
    <HistorialDeRutas>
      <BotonDeVolver />
    </HistorialDeRutas>,
  )

  fireEvent.press(screen.getByTestId('volver'))
  expect(mockReemplazar).toHaveBeenLastCalledWith('/')
})

test('sin nada atrás, volver va al listado', () => {
  // Pasa al entrar por un link o al recargar: no hay historial que seguir y
  // quedarse en la pantalla sería un botón que no hace nada.
  recorrer(['/movimiento'])

  fireEvent.press(screen.getByTestId('volver'))

  expect(mockReemplazar).toHaveBeenCalledWith('/')
})
