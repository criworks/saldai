import { PortalHost } from '@rn-primitives/portal'
import { render, screen, fireEvent } from '@testing-library/react-native'
import React, { ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { SelectorDeAnio } from '../componentes/SelectorDeAnio'

/**
 * Medidas a mano y no `initialWindowMetrics`, que en los tests viene en `null`:
 * sin métricas iniciales el provider no dibuja a sus hijos hasta medir, y el
 * árbol queda vacío. El inset de abajo es el de un Android con gestos.
 */
const METRICAS = {
  frame: { x: 0, y: 0, width: 412, height: 917 },
  insets: { top: 24, left: 0, right: 0, bottom: 24 },
}

const anios = [2024, 2025, 2026]

/**
 * El selector va por un Portal, así que necesita su host, y la hoja lee el
 * inset de abajo para no quedar debajo de la barra de navegación: sin el
 * provider de safe area no hay inset que leer.
 */
const envoltorio = ({ children }: { children: ReactNode }) => (
  <SafeAreaProvider initialMetrics={METRICAS}>
    {children}
    <PortalHost />
  </SafeAreaProvider>
)

function montar({ visible = true, onElegir = jest.fn(), onCancel = jest.fn() } = {}) {
  render(
    <SelectorDeAnio
      visible={visible}
      anio={2026}
      anios={anios}
      onElegir={onElegir}
      onCancel={onCancel}
    />,
    { wrapper: envoltorio },
  )
  return { onElegir, onCancel }
}

test('elegir un año lo devuelve', () => {
  const { onElegir } = montar()

  fireEvent.press(screen.getByLabelText('2024'))

  expect(onElegir).toHaveBeenCalledWith(2024)
})

test('el año que se está mirando queda marcado como seleccionado', () => {
  montar()

  expect(screen.getByLabelText('2026').props.accessibilityState).toMatchObject({ selected: true })
  expect(screen.getByLabelText('2025').props.accessibilityState).toMatchObject({ selected: false })
})

test('cerrado no dibuja ningún año', () => {
  montar({ visible: false })

  expect(screen.queryByLabelText('2026')).toBeNull()
})
