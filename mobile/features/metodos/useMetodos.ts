import type { NuevoMetodo } from '@saldai/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { llaves } from '@/lib/consultas'
import {
  crearMetodo,
  editarMetodo,
  eliminarMetodo,
  fetchMetodos,
  sembrarMetodos,
} from './api'

/**
 * Los métodos de pago del usuario, y las escrituras sobre ellos.
 *
 * Las mutaciones invalidan solo esta lista: los movimientos ya registrados
 * guardan el **código** de su método como texto, así que renombrar uno no
 * cambia ninguno. Invalidar también los movimientos haría una consulta de más
 * por cada letra corregida.
 *
 * Cambiarle el código a un método sí deja los movimientos viejos apuntando al
 * anterior, y es a propósito: un movimiento guarda con qué se pagó, que es
 * información del pasado. Por eso el código se escribe una vez y la pantalla
 * lo deja editar, pero no reescribe nada hacia atrás.
 */
export function useMetodos() {
  const cliente = useQueryClient()

  const consulta = useQuery({
    queryKey: llaves.metodos(),
    queryFn: fetchMetodos,
  })

  const invalidar = () => cliente.invalidateQueries({ queryKey: llaves.metodos() })

  const alta = useMutation({
    mutationFn: (metodo: NuevoMetodo) => crearMetodo(metodo),
    onSuccess: invalidar,
  })

  const edicion = useMutation({
    mutationFn: ({ id, metodo }: { id: string; metodo: NuevoMetodo }) =>
      editarMetodo(id, metodo),
    onSuccess: invalidar,
  })

  const baja = useMutation({
    mutationFn: (id: string) => eliminarMetodo(id),
    onSuccess: invalidar,
  })

  const siembra = useMutation({
    mutationFn: sembrarMetodos,
    onSuccess: invalidar,
  })

  return {
    metodos: consulta.data?.datos ?? [],
    cargando: consulta.isLoading,
    error: consulta.error instanceof Error ? consulta.error.message : null,
    crear: alta.mutateAsync,
    creando: alta.isPending,
    // El error de la mutación va aparte del de la consulta: "ya tenés un
    // método con ese nombre" se muestra en la fila que se está escribiendo, no
    // arriba como un error de la pantalla.
    errorAlCrear: alta.error instanceof Error ? alta.error.message : null,
    editar: edicion.mutateAsync,
    editando: edicion.isPending,
    eliminar: baja.mutateAsync,
    eliminando: baja.isPending,
    sembrar: siembra.mutateAsync,
    sembrando: siembra.isPending,
  }
}
