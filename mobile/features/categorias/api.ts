import type { CategoriasPropias, NuevaCategoria, RespuestaDeCategoria } from '@saldai/core'
import { API_URL, getAuthHeaders, leerError } from '@/lib/peticiones'

/**
 * Las categorías que el usuario declaró.
 *
 * No son el catálogo de `@saldai/core`: ese sigue siendo lo que el parser usa
 * para adivinar a partir de lo que se escribió. Estas son las que la pantalla
 * lista, y la lista vacía es un estado normal y no un error.
 */
export async function fetchCategorias(): Promise<CategoriasPropias> {
  const res = await fetch(`${API_URL}/categorias`, {
    method: 'GET',
    headers: await getAuthHeaders(),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al leer las categorías')
    )
  }

  return res.json()
}

export async function crearCategoria(categoria: NuevaCategoria): Promise<RespuestaDeCategoria> {
  const res = await fetch(`${API_URL}/categorias`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(categoria),
  })

  if (!res.ok) {
    // El 409 del nombre repetido trae su propio mensaje en `errores`, que es el
    // que el usuario tiene que leer: el genérico no le diría qué arreglar.
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al crear la categoría')
    )
  }

  return res.json()
}

export async function editarCategoria(
  id: string,
  categoria: NuevaCategoria
): Promise<RespuestaDeCategoria> {
  const res = await fetch(`${API_URL}/categorias/${id}`, {
    method: 'PATCH',
    headers: await getAuthHeaders(),
    body: JSON.stringify(categoria),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al editar la categoría')
    )
  }

  return res.json()
}

export async function eliminarCategoria(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/categorias/${id}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al eliminar la categoría')
    )
  }
}
