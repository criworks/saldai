import type { NuevaCategoria } from '@saldai/core'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { llaves } from '@/lib/consultas'
import { crearCategoria, editarCategoria, eliminarCategoria, fetchCategorias } from './api'

/**
 * Las categorías del usuario, y las tres escrituras sobre ellas.
 *
 * Las mutaciones invalidan solo esta lista: los movimientos ya registrados
 * guardan el nombre de su categoría como texto, así que crear, renombrar o
 * borrar una no cambia ninguno. Invalidar también los movimientos haría una
 * consulta de más por cada letra corregida.
 */
export function useCategorias() {
  const cliente = useQueryClient()

  const consulta = useQuery({
    queryKey: llaves.categorias(),
    queryFn: fetchCategorias,
  })

  const invalidar = () => cliente.invalidateQueries({ queryKey: llaves.categorias() })

  const alta = useMutation({
    mutationFn: (categoria: NuevaCategoria) => crearCategoria(categoria),
    onSuccess: invalidar,
  })

  const edicion = useMutation({
    mutationFn: ({ id, categoria }: { id: string; categoria: NuevaCategoria }) =>
      editarCategoria(id, categoria),
    onSuccess: invalidar,
  })

  const baja = useMutation({
    mutationFn: (id: string) => eliminarCategoria(id),
    onSuccess: invalidar,
  })

  return {
    categorias: consulta.data?.datos ?? [],
    cargando: consulta.isLoading,
    error: consulta.error instanceof Error ? consulta.error.message : null,
    crear: alta.mutateAsync,
    creando: alta.isPending,
    // El error de la mutación va aparte del de la consulta: "ya tenés una
    // categoría con ese nombre" se muestra en la fila que se está escribiendo,
    // no arriba como un error de la pantalla.
    errorAlCrear: alta.error instanceof Error ? alta.error.message : null,
    editar: edicion.mutateAsync,
    editando: edicion.isPending,
    eliminar: baja.mutateAsync,
    eliminando: baja.isPending,
  }
}
