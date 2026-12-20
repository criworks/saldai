import { useFocusEffect } from 'expo-router'
import { useCallback, useRef } from 'react'

/**
 * La categoría que el usuario acaba de crear para usarla en el movimiento que
 * dejó a medias.
 *
 * El `+` del selector de la captura lleva a Capacidades > Categorías, y al
 * volver con la flecha el movimiento tiene que estar como estaba pero con la
 * categoría nueva ya elegida. El nombre no puede viajar en los params de la
 * ruta: `router.back()` vuelve a la pantalla anterior tal como quedó, y no
 * admite mandarle nada. Y un evento tampoco sirve, porque se emite mientras la
 * pantalla del movimiento **no** está en foco, así que no habría nadie
 * escuchando.
 *
 * Por eso es un buzón de un solo casillero: la pantalla de categorías deja el
 * nombre, y la primera pantalla de movimiento que vuelva al foco se lo lleva y
 * lo vacía. Guarda el último porque es el que el usuario eligió: si creó tres
 * seguidas antes de volver, la que quiere usar es la última.
 */
let pendiente: string | null = null

/**
 * Deja el nombre para quien vuelva. Solo lo llama la pantalla de categorías
 * cuando se entró a ella **desde un movimiento**: si lo dejara siempre, crear
 * una categoría desde Capacidades le cambiaría la categoría al próximo
 * movimiento que se escriba.
 */
export function dejarCategoriaRecienCreada(nombre: string) {
  pendiente = nombre
}

/** Para los tests: deja el buzón vacío entre uno y otro. */
export function olvidarCategoriaRecienCreada() {
  pendiente = null
}

/**
 * Aplica la categoría recién creada, una sola vez, al volver al foco.
 *
 * El handler se lee de un ref y no se captura en el efecto, por lo mismo que en
 * `useAccionesDeLaBarra`: se rearma en cada render y tiene que llegarle al
 * borrador que está en pantalla y no al del primer render.
 */
export function useCategoriaRecienCreada(aplicar: (nombre: string) => void) {
  const ultimo = useRef(aplicar)
  ultimo.current = aplicar

  useFocusEffect(
    useCallback(() => {
      if (!pendiente) return
      const nombre = pendiente
      pendiente = null
      ultimo.current(nombre)
    }, []),
  )
}
