import {
  isoAChileno,
  type Frecuencia,
  type Repeticion,
  type Movimiento,
  type PropuestaPendiente,
} from '@saldai/core'
import { useLocalSearchParams } from 'expo-router'
import { useVolver } from '@/features/navegacion'
import { Trash } from 'phosphor-react-native'
import React, { useEffect, useMemo, useState } from 'react'
import { ActivityIndicator, Text, View } from 'react-native'
import { Alert } from '@/components/ui/Alert'
import { ConfirmationModal } from '@/components/ui/ConfirmationModal'
import { colors } from '@/constants/theme'
import {
  borradorDe,
  cambioPendiente,
  diaDesdeIso,
  FormularioDeMovimiento,
  isoDelDia,
  useAccionesDeLaBarra,
  useMovimiento,
  useMovimientos,
  type BorradorDeMovimiento,
} from '@/features/movimientos'
import { usePreferencias } from '@/features/perfil'
import {
  BotonDeRecurrencia,
  usePropuestas,
  useRecurrenciaDeMovimiento,
  useRecurrencias,
} from '@/features/recurrencias'

/**
 * Lo que la pantalla está mostrando, con su tipo adentro.
 *
 * Es una unión y no dos piezas de estado sueltas porque el tipo tiene que venir
 * de **lo que se cargó** y no de los parámetros: eran dos fuentes para el mismo
 * dato, y leer una propuesta de los parámetros con un movimiento guardado en el
 * estado es exactamente el desfase que mandaba el PATCH contra el sujeto
 * anterior.
 */
type Sujeto =
  | { tipo: 'propuesta'; propuesta: PropuestaPendiente }
  | { tipo: 'movimiento'; movimiento: Movimiento }

/**
 * Un movimiento, en sus dos estados: **por confirmar** y **confirmado**.
 *
 * Es una sola pantalla porque es una sola cosa. Antes eran dos bottom sheets
 * —el editor y el confirmador— con el mismo formulario escrito dos veces, y
 * ninguno de los dos se parecía a la captura, que lo tenía escrito una tercera
 * vez. Lo que de verdad cambia entre los tres casos es qué significan los dos
 * botones de abajo:
 *
 * | Estado        | El check               | El tacho                       |
 * |---------------|------------------------|--------------------------------|
 * | Por confirmar | confirma la propuesta  | la omite (no crea movimiento)  |
 * | Confirmado    | guarda la corrección   | elimina el movimiento          |
 *
 * Omitir y eliminar son lo mismo visto desde la persona: "este movimiento no
 * va". Por eso es el mismo botón, y por eso el ciclo de vida es de la vista y
 * no una columna de la fila: una propuesta pendiente sigue siendo la **ausencia
 * de una decisión** en `ocurrencias_recurrentes`.
 *
 * La barra de abajo la dibuja el footer de la app, que sabe en qué ruta está, y
 * los dos botones llegan acá como eventos.
 */
export default function MovimientoScreen() {
  // Volver es volver a donde se entró, y eso lo sabe el historial de rutas y
  // no el navegador de tabs, cuyo "atrás" es la primera pestaña.
  const volver = useVolver()
  const { id, recurrenciaId, fecha } = useLocalSearchParams<{
    id?: string
    recurrenciaId?: string
    fecha?: string
  }>()

  // El movimiento y la propuesta salen de lo que ya está en pantalla y no de
  // una consulta nueva: a esta ruta se entra tocando una fila del mes que se
  // está mirando, así que la fila ya está en la caché. Por la navegación viaja
  // solo su identidad, que es lo único que sobrevive a un refetch.
  const { datos } = useMovimientos()
  const { propuestas, confirmar, confirmando, omitir, omitiendo } = usePropuestas()
  const { atarRecurrencia, atando, editar, editando, eliminar, eliminando } = useMovimiento()

  // La recurrencia es una función conmutable del perfil: apagada, el botón no
  // aparece y no se consulta ningún plan. Si apareciera, se podrían crear planes
  // que después no se ven en ningún lado.
  const { recurrenciasVisibles } = usePreferencias()
  const {
    editar: editarPlan,
    editando: editandoPlan,
    terminar,
    terminando,
  } = useRecurrencias()

  const movimiento = useMemo<Movimiento | null>(
    () => (id ? (datos?.datos ?? []).find((m) => String(m.id) === id) ?? null : null),
    [id, datos]
  )
  const propuesta = useMemo<PropuestaPendiente | null>(
    () =>
      recurrenciaId && fecha
        ? propuestas.find((p) => p.recurrenciaId === recurrenciaId && p.fecha === fecha) ?? null
        : null,
    [recurrenciaId, fecha, propuestas]
  )

  // La identidad de lo que la pantalla está mostrando.
  //
  // Hace falta porque esta ruta vive en las tabs y **queda montada** cuando se
  // vuelve atrás: el siguiente `push` entra al mismo componente con su estado
  // intacto. Sin atar el borrador a esta llave, abrir otra fila mostraba el
  // movimiento anterior, y las acciones se mandaban contra el sujeto viejo
  // —con una propuesta en pantalla y un movimiento guardado, el PATCH salía con
  // un id `undefined` y la API respondía que no era un uuid—.
  const llaveDelSujeto = id ?? (recurrenciaId && fecha ? `${recurrenciaId}|${fecha}` : '')

  // Lo que se está editando, y lo que había cuando se abrió. Se arma **una sola
  // vez por sujeto**, con lo primero que llega: un refetch del mes pisaría lo
  // que la persona está escribiendo, y confirmar una propuesta la saca de la
  // lista, así que sin la copia la pantalla se quedaría sin nada que mostrar
  // justo mientras vuelve atrás.
  const [borrador, setBorrador] = useState<BorradorDeMovimiento | null>(null)
  const [sujeto, setSujeto] = useState<Sujeto | null>(null)
  const [cargado, setCargado] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [confirmarBorrado, setConfirmarBorrado] = useState(false)

  useEffect(() => {
    if (cargado === llaveDelSujeto) return

    if (propuesta) {
      // El borrador de una propuesta se arma con lo mismo que el de un
      // movimiento: confirmar es corregir el movimiento que el plan propone.
      setBorrador(borradorDe(propuesta.movimiento))
      setSujeto({ tipo: 'propuesta', propuesta })
    } else if (movimiento) {
      setBorrador(borradorDe(movimiento))
      setSujeto({ tipo: 'movimiento', movimiento })
    } else {
      // Todavía no llegó a la caché: no se arma nada y la pantalla espera. Sin
      // este caso, el borrador del sujeto anterior seguiría en pantalla.
      return
    }

    setCargado(llaveDelSujeto)
    // El error y el modal son del sujeto anterior y no de este.
    setError('')
    setConfirmarBorrado(false)
  }, [cargado, llaveDelSujeto, movimiento, propuesta])

  // De qué plan viene este movimiento. En una propuesta es el plan que la
  // propone; en un movimiento registrado, el que trae su fila. En los dos casos
  // lo que importa es el plan **vivo** de la cadena, y eso lo resuelve el hook:
  // desde un movimiento de marzo, el id que trae la fila puede ser una versión
  // ya cerrada.
  const idDelPlan =
    sujeto?.tipo === 'propuesta'
      ? sujeto.propuesta.recurrenciaId
      : sujeto?.movimiento.recurrencia_id ?? null
  const { plan } = useRecurrenciaDeMovimiento(recurrenciasVisibles ? idDelPlan : null)

  const ocupado =
    editando || eliminando || confirmando || omitiendo || atando || editandoPlan || terminando

  const cambiar = (cambio: Partial<BorradorDeMovimiento>) => {
    setBorrador((previo) => (previo ? { ...previo, ...cambio } : previo))
  }

  /**
   * Elegir la frecuencia, que según el caso crea el plan o lo cambia.
   *
   * Con plan es "editar de aquí en adelante" desde hoy: las propuestas
   * pendientes de antes de hoy siguen siendo del plan como estaba, que es lo que
   * protege la cadena. Sin plan, el movimiento queda atado a uno nuevo anclado en
   * su fecha, y esa primera ocurrencia nace confirmada.
   */
  const elegirFrecuencia = async (frecuencia: Frecuencia, repeticion: Repeticion) => {
    try {
      if (plan) {
        await editarPlan({
          id: plan.id,
          cambio: { desde: isoDelDia(new Date()), frecuencia, repeticion },
        })
      } else if (sujeto?.tipo === 'movimiento') {
        await atarRecurrencia({
          id: String(sujeto.movimiento.id),
          recurrencia: { frecuencia, repeticion },
        })
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar la recurrencia')
    }
  }

  const quitarRecurrencia = async () => {
    if (!plan) return
    try {
      await terminar(plan.id)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo eliminar la recurrencia')
    }
  }

  const guardar = async () => {
    if (!borrador || !sujeto) return
    try {
      if (sujeto.tipo === 'propuesta') {
        const { propuesta: laPropuesta } = sujeto
        await confirmar({
          recurrenciaId: laPropuesta.recurrenciaId,
          // La fecha que cierra la propuesta es la **prevista**, la que el plan
          // proponía; si la persona le cambió la fecha, eso va en el cambio.
          fecha: laPropuesta.fecha,
          // Confirmar sin tocar nada manda `{}`, y eso es válido: no es un
          // cuerpo vacío que se rechaza, es "confirmo lo que proponés".
          cambio: cambioPendiente(laPropuesta.movimiento, borrador),
        })
      } else {
        const elMovimiento = sujeto.movimiento
        const cambio = cambioPendiente(elMovimiento, borrador)
        // Sin nada que guardar el check es simplemente volver: un PATCH vacío
        // lo rechaza la API, y además marcaría campos como editados a mano.
        if (Object.keys(cambio).length > 0) {
          await editar({ id: String(elMovimiento.id), cambio })
        }
      }
      volver()
    } catch (e) {
      // La pantalla queda abierta con lo escrito: salir ante un error perdería
      // la corrección sin haberla guardado.
      setError(e instanceof Error ? e.message : 'No se pudo guardar')
    }
  }

  const descartar = async () => {
    if (!sujeto) return
    try {
      if (sujeto.tipo === 'propuesta') {
        const { propuesta: laPropuesta } = sujeto
        await omitir({ recurrenciaId: laPropuesta.recurrenciaId, fecha: laPropuesta.fecha })
      } else {
        await eliminar(String(sujeto.movimiento.id))
      }
      volver()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo descartar el movimiento')
    }
  }

  // Omitir no pide confirmación: no borra nada y la decisión se puede deshacer
  // desde la pantalla de la recurrencia. Eliminar sí, porque no se recupera.
  const pedirDescartar = () => {
    if (sujeto?.tipo === 'propuesta') {
      descartar()
      return
    }
    setConfirmarBorrado(true)
  }

  useAccionesDeLaBarra(guardar, pedirDescartar)

  if (!borrador || cargado !== llaveDelSujeto) {
    // O todavía no llegó el mes a la caché, o la fila ya no está (se eliminó en
    // otro lado). Las dos se ven igual y de las dos se sale con la flecha del
    // footer, así que no hay dos mensajes distintos que escribir. Y mientras el
    // borrador sea de otro sujeto no se dibuja: es de la vez anterior que se
    // abrió esta pantalla.
    return (
      <View className="flex-1 bg-background items-center justify-center">
        <ActivityIndicator size="small" color={colors.textMuted} />
      </View>
    )
  }

  return (
    <View className="flex-1 bg-background">
      <Alert visible={!!error} message={error} type="error" />

      {/*
        El encabezado solo aparece por confirmar: es lo que explica por qué esta
        pantalla está pidiendo algo, y se queda con la fecha **prevista** incluso
        si la persona le cambia la fecha al movimiento. Un movimiento ya
        confirmado no necesita decir que lo está.
      */}
      {sujeto?.tipo === 'propuesta' && (
        <View className="px-xl pt-xl">
          <Text className="text-card-foreground text-subtitle font-medium">Por confirmar</Text>
          <Text className="text-muted-foreground text-base font-normal">
            {`Del ${isoAChileno(sujeto.propuesta.fecha)}`}
          </Text>
        </View>
      )}

      <FormularioDeMovimiento
        valores={borrador}
        onCambiar={cambiar}
        fechaTexto={isoAChileno(borrador.fecha)}
        fechaDelPicker={diaDesdeIso(borrador.fecha)}
        onElegirFecha={(elegida) => cambiar({ fecha: isoDelDia(elegida) })}
        /*
          El campo de nota está oculto por pedido de producto, hasta que se
          decida qué lugar tiene en la pantalla. No se borró nada: la columna
          sigue ahí, el borrador la arrastra y `cambioPendiente` no la manda si
          no cambió, así que una nota ya guardada se conserva. El formulario
          sigue sabiendo dibujarla —la recurrencia la muestra— y volver a
          mostrarla acá es devolver `mostrarNotas`.
        */
        ocupado={ocupado}
        accionesDeLaFila={
          recurrenciasVisibles ? (
            <BotonDeRecurrencia
              plan={plan}
              // Sin plan, el ancla va a ser la fecha del movimiento: es la que
              // `atar_recurrencia_a_movimiento` escribe en `vigente_desde`.
              ancla={borrador.fecha}
              onElegir={elegirFrecuencia}
              onQuitar={quitarRecurrencia}
              ocupado={ocupado}
            />
          ) : null
        }
      />

      <ConfirmationModal
        visible={confirmarBorrado}
        title={`Confirma que vas a eliminar "${borrador.item}". No se puede recuperar.`}
        icon={<Trash size={24} color={colors.errorStrong} weight="regular" />}
        buttonText="Eliminar movimiento"
        buttonVariant="destructive"
        onConfirm={() => {
          setConfirmarBorrado(false)
          descartar()
        }}
        onCancel={() => setConfirmarBorrado(false)}
      />
    </View>
  )
}
