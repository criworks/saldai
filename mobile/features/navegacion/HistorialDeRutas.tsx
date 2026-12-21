import { router, usePathname } from 'expo-router'
import React, { createContext, ReactNode, useCallback, useContext, useEffect, useRef } from 'react'

/** Cuántas rutas se recuerdan. Alcanza de sobra y la pila no crece sin fin. */
const LARGO_MAXIMO = 20

const Contexto = createContext<() => void>(() => {})

/**
 * Recuerda por dónde pasó el usuario, para que "volver" vuelva ahí.
 *
 * Las pantallas de detalle —un movimiento, una recurrencia— son rutas del
 * navegador de tabs, y ahí "atrás" no es una pila: React Navigation resuelve
 * `goBack()` con su `backBehavior`, que como mucho recuerda el orden de las
 * pestañas visitadas y no siempre coincide con lo que el usuario entiende por
 * volver. Eliminar una recurrencia abierta desde Recurrencias terminaba en el
 * listado del mes, que es la primera pestaña.
 *
 * Así que la ruta anterior se guarda acá y volver es navegar a ella. Es una
 * pila de rutas sin parámetros: las pantallas desde las que se entra a un
 * detalle —el listado, Recurrencias, Capacidades— no los usan, y guardarlos
 * obligaría a decidir cuáles siguen siendo válidos al volver.
 */
export function HistorialDeRutas({ children }: { children: ReactNode }) {
  const ruta = usePathname()
  const pila = useRef<string[]>([])

  useEffect(() => {
    // Ir y volver a la misma ruta no apila dos veces: si no, volver una vez no
    // movería nada y parecería que el botón no hace nada.
    if (pila.current[pila.current.length - 1] === ruta) return
    pila.current = [...pila.current, ruta].slice(-LARGO_MAXIMO)
  }, [ruta])

  const volver = useCallback(() => {
    // Se saca la actual; la que queda arriba es a donde se vuelve. `replace` y
    // no `push` porque volver no es avanzar: apilar la de atrás dejaría el
    // historial creciendo a cada ida y vuelta.
    pila.current = pila.current.slice(0, -1)
    const anterior = pila.current[pila.current.length - 1]
    router.replace(anterior ?? '/')
  }, [])

  return <Contexto.Provider value={volver}>{children}</Contexto.Provider>
}

/** Vuelve a la ruta anterior, la que el usuario estaba mirando antes de esta. */
export function useVolver() {
  return useContext(Contexto)
}
