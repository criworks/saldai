import { anioDeIso, categorizar, mesDeIso, METODO_DEFAULT, registrarMovimiento } from '@saldai/core'
import type { Movimiento, MovimientosDelMes, RecurrenciaDeMovimiento } from '@saldai/core'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useRef, useState } from 'react'
import { CampoClave } from '@/constants/theme'
import { llaves } from '@/lib/consultas'
import { zonaDelDispositivo } from '@/lib/zona'
import { useCategorias } from '@/features/categorias'
import { crearMovimiento } from './api'

/**
 * La llave de caché del mes al que pertenece una fecha ISO. `null` si la fecha
 * no se pudo leer, que es lo mismo que decir que no hay mes que actualizar.
 */
function llaveDelMesDe(fecha: string | null | undefined) {
  const mes = mesDeIso(fecha)
  const anio = anioDeIso(fecha)
  if (mes === null || anio === null) return null
  return llaves.movimientosDelMes(mes, anio)
}

/**
 * Arma el movimiento provisorio que se muestra mientras la API responde.
 *
 * El parser vive en `@saldai/core`, así que mobile puede leer el input sin
 * pasar por la red y el movimiento aparece en la lista al toque. Lo que importa es
 * que el "ayer" provisorio caiga en el mismo día que el del servidor, y por eso
 * se le pasa **la misma zona** que va en el cuerpo del pedido: antes no se le
 * pasaba ninguna y las dos puntas asumían Chile, así que para un usuario en
 * otra zona el provisorio y la fila real podían caer en días distintos. Por lo
 * mismo se le pasan las categorías del usuario: la API las carga antes de
 * parsear, y sin ellas acá el provisorio mostraría "Sin categoría" en una fila
 * que un segundo después aparece categorizada.
 */
function movimientoProvisorio(
  input: string,
  zona?: string,
  categoriasPropias: string[] = []
): Movimiento | null {
  const { ok, datos } = registrarMovimiento(input, { zona, categoriasPropias })
  if (!ok || !datos) return null

  return {
    // La fila real trae el id de Postgres; este es solo para la key de la lista
    // y lo reemplaza el refetch de `onSettled`.
    id: `provisorio-${Date.now()}`,
    monto: datos.monto,
    monto_formateado: datos.montoFormateado,
    item: datos.item,
    categoria: datos.categoria,
    fecha: datos.fecha,
    metodo: datos.metodo,
  }
}

export function useMovimientoMutation() {
  const cliente = useQueryClient()

  // Las categorías del usuario, para que lo que la app adelanta coincida con lo
  // que la API va a guardar: allá se cargan antes de parsear. Sale de la caché
  // de la consulta, así que escribir un movimiento no pide nada extra.
  const { categorias } = useCategorias()
  const nombresDeCategorias = useMemo(
    () => categorias.map((categoria) => categoria.nombre),
    [categorias]
  )

  // El mensaje de resultado se borra a los 4 segundos. Si el usuario guarda
  // otro movimiento antes, el temporizador del anterior se cancela: si no, borraba
  // el mensaje del nuevo apenas aparecía.
  const temporizador = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [valores, setValores] = useState<Record<CampoClave, string>>({
    monto: '',
    item: '',
    categoria: '',
    fecha: '',
  })
  const [metodo, setMetodo] = useState(METODO_DEFAULT)
  // La recurrencia que la persona eligió antes de guardar, si eligió alguna.
  // Viaja **con el alta** y no en una llamada después: el plan se ancla en la
  // fecha del movimiento y su primera ocurrencia queda confirmada, así que las
  // dos escrituras se ven juntas o no se ven (la API lo hace en una función de
  // Postgres).
  const [recurrencia, setRecurrencia] = useState<RecurrenciaDeMovimiento | null>(null)
  const [mensaje, setMensaje] = useState('')
  const [lastSaved, setLastSaved] = useState<{ monto: string, descripcion: string } | null>(null)

  // Si la pantalla se va antes de que el temporizador corra, no queda un
  // setState pendiente sobre algo que ya no está montado.
  useEffect(() => () => {
    if (temporizador.current) clearTimeout(temporizador.current)
  }, [])

  const handleChange = (key: CampoClave, val: string) => {
    setValores(prev => ({ ...prev, [key]: val }))
  }

  const buildInput = () => {
    return [valores.monto, valores.item, valores.categoria, valores.fecha, metodo].join(', ')
  }

  const limpiarEnUnRato = () => {
    if (temporizador.current) clearTimeout(temporizador.current)
    temporizador.current = setTimeout(() => {
      mutacion.reset()
      setMensaje('')
      setLastSaved(null)
    }, 4000)
  }

  const mutacion = useMutation({
    mutationFn: (input: string) =>
      crearMovimiento(input, zonaDelDispositivo(), recurrencia ?? undefined),

    // Alta optimista: el movimiento entra en la lista del mes que le toca por fecha,
    // que no siempre es el mes que se está mirando (un movimiento de "ayer" el día 1
    // es del mes anterior).
    async onMutate(input: string) {
      if (temporizador.current) clearTimeout(temporizador.current)
      const provisorio = movimientoProvisorio(input, zonaDelDispositivo(), nombresDeCategorias)
      if (!provisorio) return {}

      const llave = llaveDelMesDe(provisorio.fecha)
      if (!llave) return {}
      await cliente.cancelQueries({ queryKey: llave })

      const previo = cliente.getQueryData<MovimientosDelMes>(llave)
      // Si ese mes no está en caché no hay nada que mostrar de más: lo va a
      // traer completo cuando se abra.
      if (previo) {
        cliente.setQueryData<MovimientosDelMes>(llave, {
          ...previo,
          datos: [provisorio, ...(previo.datos ?? [])],
          total: (previo.total ?? 0) + provisorio.monto,
        })
      }

      return { llave, previo }
    },

    onError(error, _input, contexto) {
      // Si la API rechazó el movimiento, la lista vuelve a como estaba.
      if (contexto?.llave && contexto.previo) {
        cliente.setQueryData(contexto.llave, contexto.previo)
      }
      setMensaje(error instanceof Error ? error.message : 'no se pudo conectar con la api')
      limpiarEnUnRato()
    },

    onSuccess(json) {
      setMensaje(`${json.datos.montoFormateado} · ${json.datos.categoria}`)
      setLastSaved({
        monto: json.datos.montoFormateado,
        descripcion: json.datos.item,
      })

      setValores({ monto: '', item: '', categoria: '', fecha: '' })
      setMetodo(METODO_DEFAULT)
      setRecurrencia(null)

      // Si el alta creó un plan, lo que queda por confirmar cambió en el mismo
      // momento: el plan se ancla en la fecha del movimiento y propone de ahí a
      // hoy. Sin esto, las propuestas no aparecen en los días del mes hasta el
      // siguiente refetch.
      if (json.recurrenciaId) {
        cliente.invalidateQueries({ queryKey: llaves.recurrencias() })
        cliente.invalidateQueries({ queryKey: llaves.todasLasPropuestas() })
      }

      limpiarEnUnRato()
    },

    // El movimiento guardado trae el id y los campos como los dejó el servidor, así
    // que el mes afectado y los totales del año se vuelven a pedir igual.
    onSettled(json, _error, _input, contexto) {
      const fecha = json?.datos.fecha
      const llave = (fecha && llaveDelMesDe(fecha)) || contexto?.llave
      if (llave) cliente.invalidateQueries({ queryKey: llave })

      const anio = anioDeIso(fecha)
      if (anio !== null) {
        cliente.invalidateQueries({ queryKey: llaves.totalesAnuales(anio) })
      }
    },
  })

  const guardarMovimiento = async (onSuccessCallback?: () => void) => {
    if (!valores.monto || !valores.item) return

    try {
      await mutacion.mutateAsync(buildInput())
      onSuccessCallback?.()
    } catch {
      // El mensaje lo pone `onError`; acá solo se evita el unhandled rejection.
    }
  }

  const listo = Boolean(valores.monto && valores.item)

  // La categoría que el parser deduciría de la descripción si el usuario no
  // elige ninguna. Es la misma regla que aplica la API con el campo vacío, así
  // que lo que se muestra como sugerencia es lo que se guardaría.
  const categoriaInferida = useMemo(
    () => categorizar(valores.item, nombresDeCategorias),
    [valores.item, nombresDeCategorias]
  )

  // Las pantallas hablan de 'idle' | 'loading' | 'ok' | 'error', no de los
  // nombres de react-query.
  const estado = mutacion.isPending
    ? 'loading'
    : mutacion.isError
      ? 'error'
      : mutacion.isSuccess
        ? 'ok'
        : 'idle'

  return {
    valores,
    metodo,
    setMetodo,
    recurrencia,
    setRecurrencia,
    estado,
    mensaje,
    handleChange,
    guardarMovimiento,
    listo,
    lastSaved,
    categoriaInferida,
  }
}
