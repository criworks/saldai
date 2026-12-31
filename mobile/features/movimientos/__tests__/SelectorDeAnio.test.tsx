import { PortalHost } from '@rn-primitives/portal'
import { render, screen, fireEvent } from '@testing-library/react-native'
import React, { ReactNode } from 'react'

import { SelectorDeAnio } from '../componentes/SelectorDeAnio'

const anios = [2024, 2025, 2026]

/** El selector va por un Portal, así que necesita su host. */
const envoltorio = ({ children }: { children: ReactNode }) => (
  <>
    {children}
    <PortalHost />
  </>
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
