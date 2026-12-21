import React, { ReactElement } from 'react'

import TabLayout from '../_layout'

jest.mock('expo-router', () => {
  const Tabs = ({ children }: { children?: React.ReactNode }) => children
  Tabs.Screen = () => null
  return { Tabs }
})

type Props = { children?: ReactElement; backBehavior?: string }

/** Baja por los providers hasta el navegador, que es lo único que mira el test. */
function navegador(elemento: ReactElement): Props {
  let props = elemento.props as Props
  while (props.backBehavior === undefined && props.children) {
    props = props.children.props as Props
  }
  return props
}

test('volver vuelve a la pantalla anterior y no a la primera pestaña', () => {
  // El default de React Navigation es `firstRoute`: sin esto, eliminar una
  // recurrencia devolvía al listado del mes en vez de a Recurrencias, que es
  // de donde se había entrado. Vale para cualquier pantalla que se abra desde
  // otra que no sea la primera.
  expect(navegador(TabLayout() as ReactElement).backBehavior).toBe('history')
})
