const express = require('express')
const {
  aIsoCivil,
  desdeIsoCivil,
  esOcurrenciaDelPlan,
  movimientoDeLaPropuesta,
  planVigente,
  planVivoDeLaCadena,
  sumarDias,
  propuestasPendientes,
  validarCambioDeMovimiento,
  validarCambioDePlan,
  validarPlanDeRecurrencia,
} = require('@saldai/core')

const { requireAuth } = require('../middleware/auth.js')
const { repositorioDeCategorias } = require('../categorias/repositorio')
const { repositorioDeRecurrencias } = require('../recurrencias/repositorio')
const {
  hastaDelPedido,
  hoyDelPedido,
  validarIdDeRecurrencia,
  validarPropuesta,
} = require('../recurrencias/validacion')
const { conflicto, errorDeBase, errorDeEntrada, noEncontrado } = require('../respuestas')

/**
 * Las rutas de recurrencia con confirmación.
 *
 * El plan propone; **confirmar es lo que crea el movimiento**. Por eso no hay
 * ninguna ruta que registre algo sola, ni nada que corra en segundo plano: una
 * propuesta pendiente es la ausencia de una decisión, y se deriva del plan cada
 * vez que se la pide (`@saldai/core/recurrencias`).
 *
 * `zona` es la zona por defecto con la que se resuelve el "hoy", igual que en
 * las rutas de movimientos: el cliente manda la suya y acá se cae a la de la config.
 * Importa más que en un alta, porque el "hoy" decide **cuántas** propuestas se
 * le deben al usuario: con la zona equivocada, el día 1 a las 23:00 en Chile la
 * API todavía no propondría la cuota del mes.
 */
/**
 * El plan de un id y **el vivo de su cadena**.
 *
 * Las dos rutas que actúan sobre un plan existente lo necesitan igual, y por la
 * misma razón: desde un movimiento de marzo llega la versión del plan que lo
 * propuso, que puede estar cerrada por un "editar de aquí en adelante"
 * posterior. Si una de las dos resolviera la cadena y la otra no, terminar una
 * recurrencia desde un movimiento viejo cerraría una versión ya cerrada y el
 * plan seguiría proponiendo.
 *
 * Devuelve el error de la base tal cual para que la ruta responda con su propio
 * mensaje.
 */
async function planYSuCadena(repositorio, id, userId) {
  const plan = await repositorio.buscar(id, { userId })
  if (plan.error) return { error: plan.error, mensaje: 'Error al leer la recurrencia' }
  if (!plan.data) return { noExiste: true }

  const planes = await repositorio.listar({ userId })
  if (planes.error) return { error: planes.error, mensaje: 'Error al leer las recurrencias' }

  return { plan: plan.data, vivo: planVivoDeLaCadena(planes.data, id) ?? plan.data }
}

/**
 * La propuesta que viene en el pedido, comprobada contra su plan.
 *
 * Confirmar y omitir reciben lo mismo —un plan y una fecha— y tienen que
 * comprobar lo mismo: que la fecha sea de verdad una de las que ese plan
 * propone. Sin eso, el cuerpo podría cerrar cualquier fecha y crear un
 * movimiento con el monto del plan en un día que nunca se propuso, y escrita
 * dos veces era una comprobación que una de las dos rutas podía perder.
 */
async function propuestaDelPedido(repositorio, cuerpo, userId) {
  const propuesta = validarPropuesta(cuerpo)
  if (!propuesta.ok) return { errores: propuesta.errores }

  const plan = await repositorio.buscar(propuesta.valor.recurrenciaId, { userId })
  if (plan.error) return { error: plan.error, mensaje: 'Error al leer la recurrencia' }
  if (!plan.data) return { noExiste: true }

  if (!esOcurrenciaDelPlan(plan.data, propuesta.valor.fecha)) {
    return { errores: ['Esa fecha no es una ocurrencia de la recurrencia'] }
  }

  return { plan: plan.data, valor: propuesta.valor }
}

/** La respuesta de un pedido que no llegó a tener plan. */
function noSePudoLeer(res, pedido) {
  if (pedido.errores) return errorDeEntrada(res, pedido.errores)
  if (pedido.noExiste) return noEncontrado(res, 'No existe esa recurrencia')
  return errorDeBase(res, pedido.mensaje, pedido.error)
}

function rutasDeRecurrencias({ zona, limites }) {
  const router = express.Router()

  // ── GET /recurrencias ────────────────────────────────────────────────────
  //
  // Por defecto solo los planes que siguen proponiendo. Los terminados no se
  // borran (no hay DELETE en la tabla, a propósito: la cadena de planes es el
  // historial), así que sin este filtro la lista crecería con cada edición de
  // "de aquí en adelante".
  router.get('/', limites.conSesion, requireAuth, async (req, res) => {
    const { data, error } = await repositorioDeRecurrencias(req.token).listar({
      userId: req.userId,
    })

    if (error) return errorDeBase(res, 'Error al leer las recurrencias', error)

    const { hoy, advertencias } = hoyDelPedido(req.query.zona, zona)
    const datos = req.query.todas === '1' ? data : data.filter((p) => planVigente(p, hoy))

    return res.status(200).json({ ok: true, errores: [], advertencias, datos })
  })

  // ── POST /recurrencias ───────────────────────────────────────────────────
  //
  // El plan se escribe con la misma línea que un movimiento y lo lee
  // `registrarMovimiento`, el único punto de entrada de escritura: así una
  // categoría o un método significan lo mismo en un plan que en un movimiento, y la
  // fecha de la línea queda como el ancla de la recurrencia.
  router.post('/', limites.conSesion, requireAuth, async (req, res) => {
    // La línea del plan se parsea igual que la de un movimiento, así que hay que
    // pasarle las categorías del usuario: son las únicas que se reconocen, y sin
    // ellas un plan escrito con su categoría nacería sin ninguna.
    const { data: propias } = await repositorioDeCategorias(req.token).listar()
    const entrada = validarPlanDeRecurrencia(req.body, {
      zona: req.body?.zona || zona,
      categoriasPropias: (propias ?? []).map((categoria) => categoria.nombre),
    })
    if (!entrada.ok) {
      // 422 y no 400 cuando lo que falló fue leer la línea, igual que en
      // `POST /movimientos`: el cuerpo estaba bien formado, el contenido no.
      const estado = entrada.errorDeLectura ? 422 : 400
      return res
        .status(estado)
        .json({ ok: false, errores: entrada.errores, advertencias: entrada.advertencias, datos: null })
    }

    const { data, error } = await repositorioDeRecurrencias(req.token).crear(entrada.plan, {
      userId: req.userId,
    })

    if (error) return errorDeBase(res, 'Error al guardar la recurrencia', error)

    return res
      .status(201)
      .json({ ok: true, errores: [], advertencias: entrada.advertencias, datos: data })
  })

  // ── GET /recurrencias/propuestas ─────────────────────────────────────────
  //
  // Hasta hoy por defecto, y hasta donde diga `hasta` si el cliente lo manda:
  // la app muestra cada propuesta en el día que le toca, dentro del mes que se
  // está mirando, así que ese mes necesita también las que todavía no llegaron.
  // Lo atrasado viene siempre —`hasta` solo estira la ventana— porque es lo que
  // el usuario se está olvidando. La propuesta más vieja va primero, por lo
  // mismo.
  //
  // Va antes de `/:id` para que `propuestas` no se lea como un id.
  router.get('/propuestas', limites.conSesion, requireAuth, async (req, res) => {
    const repositorio = repositorioDeRecurrencias(req.token)
    const { hoy, advertencias } = hoyDelPedido(req.query.zona, zona)
    const ventana = hastaDelPedido(req.query.hasta, hoy)

    const planes = await repositorio.listar({ userId: req.userId })
    if (planes.error) return errorDeBase(res, 'Error al leer las recurrencias', planes.error)

    const decisiones = await repositorio.decisiones({ userId: req.userId })
    if (decisiones.error) {
      return errorDeBase(res, 'Error al leer las ocurrencias', decisiones.error)
    }

    const propuestas = propuestasPendientes(planes.data, decisiones.data, {
      hasta: ventana.hasta,
    })

    return res.status(200).json({
      ok: true,
      errores: [],
      advertencias: [...advertencias, ...ventana.advertencias],
      cantidad: propuestas.length,
      datos: propuestas.map(({ recurrenciaId, fecha, plan }) => ({
        recurrenciaId,
        fecha,
        // El movimiento tal como quedaría si se confirma sin tocar nada. Se
        // manda armado y no el plan crudo para que la app no tenga que volver
        // a decidir qué campo gana: lo decide el core, en un solo lugar.
        movimiento: movimientoDeLaPropuesta(plan, fecha).movimiento,
        recurrencia: plan,
      })),
    })
  })

  // ── POST /recurrencias/propuestas/confirmar ──────────────────────────────
  //
  // Crea el movimiento y cierra la propuesta, en una sola transacción (la
  // función `confirmar_ocurrencia_recurrente`). `cambio` es "editar solo esta
  // vez": se valida con lo mismo que el `PATCH` de un movimiento, y los campos
  // que de verdad difieren del plan quedan marcados en `campos_editados`, así
  // un reclasificar masivo no le pisa la corrección.
  router.post('/propuestas/confirmar', limites.conSesion, requireAuth, async (req, res) => {
    const repositorio = repositorioDeRecurrencias(req.token)

    const pedido = await propuestaDelPedido(repositorio, req.body, req.userId)
    if (!pedido.plan) return noSePudoLeer(res, pedido)

    let campos = {}
    if (req.body?.cambio !== undefined && req.body?.cambio !== null) {
      const cambio = validarCambioDeMovimiento(req.body.cambio)
      if (!cambio.ok) return errorDeEntrada(res, cambio.errores)
      campos = cambio.campos
    }

    const { movimiento, camposEditados } = movimientoDeLaPropuesta(
      pedido.plan,
      pedido.valor.fecha,
      campos
    )

    const { data, error } = await repositorio.confirmar({
      recurrenciaId: pedido.valor.recurrenciaId,
      fechaPrevista: pedido.valor.fecha,
      movimiento,
      camposEditados,
    })

    if (error) {
      // 23505 es la violación del unique de la ocurrencia: esa fecha ya estaba
      // decidida. Es lo que hace que un doble toque no cree dos movimientos, y
      // es un 409 del cliente y no un error de la base.
      if (error.code === '23505') return conflicto(res, 'Esa propuesta ya estaba decidida')
      return errorDeBase(res, 'Error al confirmar la propuesta', error)
    }

    return res.status(201).json({ ok: true, errores: [], datos: data })
  })

  // ── POST /recurrencias/propuestas/omitir ─────────────────────────────────
  //
  // Omitir no es borrar: deja escrito que esa fecha ya se decidió. No crea
  // ningún movimiento, así que no aparece en ninguna suma, y la propuesta no
  // vuelve a ofrecerse.
  router.post('/propuestas/omitir', limites.conSesion, requireAuth, async (req, res) => {
    const repositorio = repositorioDeRecurrencias(req.token)

    const pedido = await propuestaDelPedido(repositorio, req.body, req.userId)
    if (!pedido.plan) return noSePudoLeer(res, pedido)

    const { data, error } = await repositorio.omitir({
      userId: req.userId,
      recurrenciaId: pedido.valor.recurrenciaId,
      fechaPrevista: pedido.valor.fecha,
    })

    if (error) {
      if (error.code === '23505') return conflicto(res, 'Esa propuesta ya estaba decidida')
      return errorDeBase(res, 'Error al omitir la propuesta', error)
    }

    return res.status(201).json({ ok: true, errores: [], datos: data })
  })

  // ── DELETE /recurrencias/propuestas/omitida ──────────────────────────────
  //
  // Deshace una omisión: la propuesta de esa fecha vuelve a estar pendiente.
  // Solo las omitidas. Una confirmada se deshace borrando su movimiento, y eso
  // ya devuelve la propuesta por la foreign key con `on delete cascade`; borrar
  // la decisión dejando el movimiento sería el mismo movimiento dos veces.
  router.delete('/propuestas/omitida', limites.conSesion, requireAuth, async (req, res) => {
    const propuesta = validarPropuesta(req.query)
    if (!propuesta.ok) return errorDeEntrada(res, propuesta.errores)

    const { data, error } = await repositorioDeRecurrencias(req.token).deshacerOmision({
      userId: req.userId,
      recurrenciaId: propuesta.valor.recurrenciaId,
      fechaPrevista: propuesta.valor.fecha,
    })

    if (error) return errorDeBase(res, 'Error al deshacer la omisión', error)
    if (!data) return noEncontrado(res, 'No hay una omisión en esa fecha')

    return res.status(200).json({ ok: true, errores: [], datos: data })
  })

  // ── GET /recurrencias/:id ────────────────────────────────────────────────
  //
  // Un plan por id, y **el que sigue proponiendo de su cadena**. Las dos cosas,
  // porque un movimiento guarda la versión del plan que lo propuso y esa versión
  // puede estar cerrada: la app necesita el plan que el movimiento tuvo (para
  // mostrar con qué frecuencia nació) y el vivo (para poder editarlo o
  // terminarlo). Resolver la cadena en el cliente pediría la lista completa de
  // planes para abrir un movimiento.
  router.get('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const id = validarIdDeRecurrencia(req.params.id)
    if (!id.ok) return errorDeEntrada(res, id.errores)

    const cadena = await planYSuCadena(repositorioDeRecurrencias(req.token), id.valor, req.userId)
    if (!cadena.plan) return noSePudoLeer(res, cadena)

    return res.status(200).json({
      ok: true,
      errores: [],
      datos: cadena.plan,
      vivo: cadena.vivo,
    })
  })

  // ── POST /recurrencias/:id/terminar ──────────────────────────────────────
  //
  // "Eliminar la recurrencia", que es **cortar desde hoy**: el plan deja de
  // proponer y lo ya creado no se toca. Por eso escribe `vigente_hasta` el día
  // anterior a hoy y no borra nada: las propuestas pendientes de antes de hoy
  // siguen ahí hasta que el usuario las decida, que es lo que se decidió para
  // que la app no cuadre sola.
  //
  // El día lo resuelve el servidor con la zona del pedido y no lo manda el
  // cliente: "hoy" es lo único que define el corte, y un cliente con la fecha
  // mal puesta cerraría el plan en otro día sin que nada lo diga.
  //
  // Actúa sobre el plan **vivo** de la cadena, no sobre el id que llegó: desde
  // un movimiento de marzo llega la versión que lo propuso, y cerrar una versión
  // ya cerrada dejaría la recurrencia proponiendo igual.
  router.post('/:id/terminar', limites.conSesion, requireAuth, async (req, res) => {
    const id = validarIdDeRecurrencia(req.params.id)
    if (!id.ok) return errorDeEntrada(res, id.errores)

    const repositorio = repositorioDeRecurrencias(req.token)

    const cadena = await planYSuCadena(repositorio, id.valor, req.userId)
    if (!cadena.plan) return noSePudoLeer(res, cadena)
    const vivo = cadena.vivo

    const { hoy, advertencias } = hoyDelPedido(req.body?.zona, zona)
    const ayer = aIsoCivil(sumarDias(desdeIsoCivil(hoy), -1))

    // Un plan anclado hoy o después nunca propuso otra cosa que su ancla: se
    // cierra en su propia fecha de inicio, porque `vigente_hasta` no puede ser
    // anterior a `vigente_desde` (lo impide un check de la tabla).
    const corte = ayer < vivo.vigente_desde ? vivo.vigente_desde : ayer

    // Ya terminado antes del corte no se toca: terminar dos veces no puede
    // alargar la vigencia de un plan.
    if (vivo.vigente_hasta && vivo.vigente_hasta <= corte) {
      return res.status(200).json({ ok: true, errores: [], advertencias, datos: vivo })
    }

    const { data, error } = await repositorio.terminar(vivo.id, {
      userId: req.userId,
      vigenteHasta: corte,
    })

    if (error) return errorDeBase(res, 'Error al terminar la recurrencia', error)

    return res.status(200).json({ ok: true, errores: [], advertencias, datos: data })
  })

  // ── PATCH /recurrencias/:id ──────────────────────────────────────────────
  //
  // "Editar de aquí en adelante". `desde` es obligatorio: es lo que distingue
  // esta acción de "editar solo esta vez", y sin él habría que elegir un
  // default que cambiaría en silencio lo que el usuario pidió.
  //
  // Lo ya confirmado no se toca, y no porque esta ruta lo cuide: las
  // ocurrencias confirmadas son filas de `movimientos` y acá no se mira ninguna.
  router.patch('/:id', limites.conSesion, requireAuth, async (req, res) => {
    const id = validarIdDeRecurrencia(req.params.id)
    if (!id.ok) return errorDeEntrada(res, id.errores)

    const repositorio = repositorioDeRecurrencias(req.token)

    const plan = await repositorio.buscar(id.valor, { userId: req.userId })
    if (plan.error) return errorDeBase(res, 'Error al leer la recurrencia', plan.error)
    if (!plan.data) return noEncontrado(res, 'No existe esa recurrencia')

    // Las categorías válidas son las del usuario, así que hay que leerlas antes
    // de validar: sin la lista, cambiarle la categoría al plan respondería que
    // "tiene que ser una de" con ninguna adentro.
    const { data: propias } = await repositorioDeCategorias(req.token).listar()
    const cambio = validarCambioDePlan(plan.data, req.body, {
      categoriasPropias: (propias ?? []).map((categoria) => categoria.nombre),
    })
    if (!cambio.ok) return errorDeEntrada(res, cambio.errores)

    const { data, error } = await repositorio.editarDesde(id.valor, {
      desde: cambio.desde,
      plan: cambio.plan,
    })

    if (error) return errorDeBase(res, 'Error al guardar la recurrencia', error)

    return res.status(200).json({ ok: true, errores: [], datos: data })
  })

  return router
}

module.exports = { rutasDeRecurrencias }
