import { formatearMonto } from '@saldai/core'
import { useRouter } from 'expo-router'
import { CaretRight } from 'phosphor-react-native'
import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { MESES } from '@/constants/theme'

export interface EncabezadoDelMesProps {
  /** El mes que se está mirando, de 1 a 12. */
  mes: number
  /** El año que se está mirando. Se escribe solo cuando no es el de hoy. */
  anio?: number
  /** El total a mostrar debajo del nombre del mes. */
  total: number
  /** La primera carga del mes: en vez del mes y el total van dos barras. */
  loading?: boolean
}

/**
 * El bloque de arriba de las vistas del mes: el nombre del mes, que lleva a la
 * lista de meses, y un total.
 *
 * Es un componente y no una copia en cada pantalla porque lo usan el listado de
 * movimientos y el desglose por categoría, y en las dos es el mismo bloque con
 * el mismo destino. El total lo decide la pantalla: en el listado filtrado es
 * el de lo que se ve, no el del mes.
 *
 * El año va al lado del mes solo cuando no es el del calendario. Mientras la
 * app miraba un año fijo, "Octubre" alcanzaba; ahora que se puede abrir octubre
 * de hace dos años, el nombre solo no dice cuál de los dos se está mirando, y
 * escribirlo siempre le pondría el año a la pantalla que se usa todos los días.
 */
export function EncabezadoDelMes({ mes, anio, total, loading }: EncabezadoDelMesProps) {
  const router = useRouter()

  const otroAnio = anio !== undefined && anio !== new Date().getFullYear()
  const titulo = otroAnio ? `${MESES[mes - 1]} ${anio}` : MESES[mes - 1]

  return (
    <View className="w-full flex-col pt-xl pb-lg">
      {loading ? (
        <View className="flex-col gap-sm w-full items-start">
          <View className="h-[28px] w-[120px] bg-secondary rounded-full" />
          <View className="h-lg w-[80px] bg-secondary rounded-full mt-1" />
        </View>
      ) : (
        <View className="flex-col gap-sm w-full items-start">
          <Pressable
            className="flex-row items-center justify-start gap-xs active:opacity-80 py-2 -ml-2 px-2 rounded-md"
            accessibilityRole="button"
            accessibilityLabel={`${titulo}, elegir otro mes`}
            onPress={() => router.navigate('/meses')}
          >
            <Text className="text-muted-foreground text-title font-normal leading-[normal]">
              {titulo}
            </Text>
            <CaretRight size={20} className="text-muted-foreground" weight="bold" />
          </Pressable>
          <Text className="text-foreground text-body font-medium leading-[normal] text-right">
            {formatearMonto(total)}
          </Text>
        </View>
      )}
    </View>
  )
}
