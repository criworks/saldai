const { validarMetodoPropio } = require('@saldai/core/metodos-propios')
const express = require('express')

const { repositorioDeMetodos } = require('../metodos/repositorio')
const { requireAuth } = require('../middleware/auth.js')
const { conflicto, errorDeBase, errorDeEntrada, noEncontrado } = require('../respuestas')

/** El código que Postgres usa para una violación de único. */
const UNICO_VIOLADO = '23505'

/**
 * Los métodos de pago que crea el usuario.
 *
 * No se confunden con EF y TC de `@saldai/core`, que siguen describiendo los
 * movimientos ya registrados: estos son los que el usuario declaró y los que
 * la app lista.
 *
 * Las reglas de qué nombre y qué icono valen están en core y no acá, porque la
 * app las necesita para deshabilitar el botón de guardar: escritas dos veces,
 * un día la app dejaría mandar algo que la API rechaza.
 */
function rutasDeMetodos({ limites }) {
  const router = express.Router()

  // ── GET /metodos ─────────────────────────────────────────────────────────
  router.get('/', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeMetodos(req.token).listar()

    if (error) return errorDeBase(res, 'Error al leer los métodos de pago', error)

    // Sin ninguno no es un 404: el perfil existe y la lista está vacía, que es
    // justo el estado que la pantalla dibuja.
    return res.status(200).json({ ok: true, errores: [], datos: data ?? [] })
  })

  // ── POST /metodos ────────────────────────────────────────────────────────
  router.post('/', limites.conSesion, requireAuth, async (req, res) => {
    const entrada = validarMetodoPropio(req.body)
    if (!entrada.ok) return errorDeEntrada(res, entrada.errores)

    const { data, error } = await repositorioDeMetodos(req.token).crear(
      req.userId,
      entrada.valor
    )

    // El nombre repetido lo detecta el único de la tabla y no una consulta
    // previa: entre el select y el insert cabe otro pedido del mismo usuario.
    if (error?.code === UNICO_VIOLADO) {
      return conflicto(res, 'Ya tenés un método de pago con ese nombre o con esos dos caracteres.')
    }
    if (error) return errorDeBase(res, 'Error al crear el método de pago', error)

    return res.status(201).json({ ok: true, errores: [], datos: data })
  })

  // ── PATCH /metodos/:id ───────────────────────────────────────────────────
  router.patch('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const entrada = validarMetodoPropio(req.body)
    if (!entrada.ok) return errorDeEntrada(res, entrada.errores)

    const { data, error } = await repositorioDeMetodos(req.token).editar(
      req.params.id,
      entrada.valor
    )

    if (error?.code === UNICO_VIOLADO) {
      return conflicto(res, 'Ya tenés un método de pago con ese nombre o con esos dos caracteres.')
    }
    if (error) return errorDeBase(res, 'Error al editar el método de pago', error)
    if (!data) return noEncontrado(res, 'No se encontró el método de pago.')

    return res.status(200).json({ ok: true, errores: [], datos: data })
  })

  // ── DELETE /metodos/:id ──────────────────────────────────────────────────
  //
  // Borrarlo **no toca los movimientos**: guardan el método como texto, así
  // que lo ya registrado queda tal cual y lo que desaparece es el método de la
  // lista.
  router.delete('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeMetodos(req.token).eliminar(req.params.id)

    if (error) return errorDeBase(res, 'Error al eliminar el método de pago', error)
    if (!data) return noEncontrado(res, 'No se encontró el método de pago.')

    return res.status(200).json({ ok: true, errores: [], datos: null })
  })

  // ── POST /metodos/sembrar ────────────────────────────────────────────────
  //
  // Los dos de siempre, EF y TC, como métodos del perfil. Lo llama la app al
  // prender la capacidad, y es idempotente: la marca de `preferencias` evita
  // que alguien que los borró se los encuentre de vuelta al prender el switch
  // otra vez.
  router.post('/sembrar', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeMetodos(req.token).sembrar()

    if (error) return errorDeBase(res, 'Error al crear los métodos de pago iniciales', error)

    return res.status(200).json({ ok: true, errores: [], datos: data ?? [] })
  })

  return router
}

module.exports = { rutasDeMetodos }
