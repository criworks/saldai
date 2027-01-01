import type { MetodosPropios, NuevoMetodo, RespuestaDeMetodo } from '@saldai/core'
import { API_URL, getAuthHeaders, leerError } from '@/lib/peticiones'

/**
 * Los métodos de pago que el usuario declaró.
 *
 * No son EF y TC de `@saldai/core`: esos describen los movimientos que ya
 * estaban registrados, y son los dos que se le siembran al perfil la primera
 * vez que prende la capacidad. La lista vacía es un estado normal y no un
 * error.
 */
export async function fetchMetodos(): Promise<MetodosPropios> {
  const res = await fetch(`${API_URL}/metodos`, {
    method: 'GET',
    headers: await getAuthHeaders(),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al leer los métodos de pago')
    )
  }

  return res.json()
}

export async function crearMetodo(metodo: NuevoMetodo): Promise<RespuestaDeMetodo> {
  const res = await fetch(`${API_URL}/metodos`, {
    method: 'POST',
    headers: await getAuthHeaders(),
    body: JSON.stringify(metodo),
  })

  if (!res.ok) {
    // El 409 del nombre o el código repetido trae su propio mensaje en
    // `errores`, que es el que el usuario tiene que leer.
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al crear el método de pago')
    )
  }

  return res.json()
}

export async function editarMetodo(
  id: string,
  metodo: NuevoMetodo
): Promise<RespuestaDeMetodo> {
  const res = await fetch(`${API_URL}/metodos/${id}`, {
    method: 'PATCH',
    headers: await getAuthHeaders(),
    body: JSON.stringify(metodo),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al editar el método de pago')
    )
  }

  return res.json()
}

export async function eliminarMetodo(id: string): Promise<void> {
  const res = await fetch(`${API_URL}/metodos/${id}`, {
    method: 'DELETE',
    headers: await getAuthHeaders(),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al eliminar el método de pago')
    )
  }
}

/**
 * Le crea al perfil los dos de siempre, EF y TC, la primera vez que prende la
 * capacidad.
 *
 * Es idempotente del lado de la base: quien ya los tuvo y los borró no se los
 * encuentra de vuelta al prender el switch otra vez.
 */
export async function sembrarMetodos(): Promise<MetodosPropios> {
  const res = await fetch(`${API_URL}/metodos/sembrar`, {
    method: 'POST',
    headers: await getAuthHeaders(),
  })

  if (!res.ok) {
    throw new Error(
      await leerError(res, 'Error en la respuesta del servidor al crear los métodos iniciales')
    )
  }

  return res.json()
}
