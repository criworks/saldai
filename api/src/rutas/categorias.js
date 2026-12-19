const { validarCategoriaPropia } = require('@saldai/core/categorias-propias')
const express = require('express')

const { repositorioDeCategorias } = require('../categorias/repositorio')
const { requireAuth } = require('../middleware/auth.js')
const { conflicto, errorDeBase, errorDeEntrada, noEncontrado } = require('../respuestas')

/** El código que Postgres usa para una violación de único. */
const UNICO_VIOLADO = '23505'

/**
 * Las categorías que crea el usuario.
 *
 * No se confunden con el catálogo de `@saldai/core`, que sigue siendo lo que
 * el parser usa para adivinar: estas son las que el usuario declaró y las que
 * la app lista.
 *
 * Las reglas de qué nombre y qué icono valen están en core y no acá, porque la
 * app las necesita para deshabilitar el botón de guardar: escritas dos veces,
 * un día la app dejaría mandar algo que la API rechaza.
 */
function rutasDeCategorias({ limites }) {
  const router = express.Router()

  // ── GET /categorias ──────────────────────────────────────────────────────
  router.get('/', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeCategorias(req.token).listar()

    if (error) return errorDeBase(res, 'Error al leer las categorías', error)

    // Sin ninguna no es un 404: el perfil existe y la lista está vacía, que es
    // justo el estado que la pantalla dibuja.
    return res.status(200).json({ ok: true, errores: [], datos: data ?? [] })
  })

  // ── POST /categorias ─────────────────────────────────────────────────────
  router.post('/', limites.conSesion, requireAuth, async (req, res) => {
    const entrada = validarCategoriaPropia(req.body)
    if (!entrada.ok) return errorDeEntrada(res, entrada.errores)

    const { data, error } = await repositorioDeCategorias(req.token).crear(
      req.userId,
      entrada.valor
    )

    // El nombre repetido lo detecta el único de la tabla y no una consulta
    // previa: entre el select y el insert cabe otro pedido del mismo usuario.
    if (error?.code === UNICO_VIOLADO) {
      return conflicto(res, 'Ya tenés una categoría con ese nombre.')
    }
    if (error) return errorDeBase(res, 'Error al crear la categoría', error)

    return res.status(201).json({ ok: true, errores: [], datos: data })
  })

  // ── PATCH /categorias/:id ────────────────────────────────────────────────
  router.patch('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const entrada = validarCategoriaPropia(req.body)
    if (!entrada.ok) return errorDeEntrada(res, entrada.errores)

    const { data, error } = await repositorioDeCategorias(req.token).editar(
      req.params.id,
      entrada.valor
    )

    if (error?.code === UNICO_VIOLADO) {
      return conflicto(res, 'Ya tenés una categoría con ese nombre.')
    }
    if (error) return errorDeBase(res, 'Error al editar la categoría', error)
    if (!data) return noEncontrado(res, 'No se encontró la categoría.')

    return res.status(200).json({ ok: true, errores: [], datos: data })
  })

  // ── DELETE /categorias/:id ───────────────────────────────────────────────
  //
  // Borrarla **no toca los movimientos**: guardan el nombre de la categoría
  // como texto, así que lo ya registrado queda tal cual y lo que desaparece es
  // la categoría de la lista.
  router.delete('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeCategorias(req.token).eliminar(req.params.id)

    if (error) return errorDeBase(res, 'Error al eliminar la categoría', error)
    if (!data) return noEncontrado(res, 'No se encontró la categoría.')

    return res.status(200).json({ ok: true, errores: [], datos: null })
  })

  return router
}

module.exports = { rutasDeCategorias }
