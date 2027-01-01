import { formatearMonto, NOMBRES_METODOS } from '@saldai/core'
import type { Metodo } from '@saldai/core'
import { useRouter } from 'expo-router'
import React from 'react'
import { FlatList, Pressable, RefreshControl, Text, View } from 'react-native'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { Alert } from '@/components/ui/Alert'
import { colors } from '@/constants/theme'
import {
  EncabezadoDelMes,
  ESPACIO_PARA_EL_FOOTER,
  ExpenseItem,
  useFilter,
  useMovimientos,
} from '@/features/movimientos'
import { usePreferencias } from '@/features/perfil'

/**
 * El mes visto por método de pago: una fila por método con lo que se pagó con
 * él.
 *
 * Es el gemelo de `por-categoria` y funciona igual: la suma la deriva
 * `MovimientosContext` de los movimientos que ya están en caché, así que no es
 * otra consulta y el mes elegido se arrastra solo. Tocar una fila deja el
 * listado filtrado por ese método, que es el camino de "cuánto pagué con la
 * tarjeta" a "en qué exactamente".
 *
 * Las filas van en el orden del catálogo y no por monto, que es la diferencia
 * con el desglose por categoría: son dos filas fijas, y ordenarlas por lo
 * gastado las haría cambiar de lugar de un mes a otro.
 */
export default function PorMetodoScreen() {
  const router = useRouter()
  const { mes, anio, metodos, loading, refreshing, error, fetchMovimientos, totalMes } = useMovimientos()
  const { setSelectedMetodo } = useFilter()
  const { metodosVisibles } = usePreferencias()

  const insets = useSafeAreaInsets()
  const listPaddingBottom = ESPACIO_PARA_EL_FOOTER + insets.bottom

  const verMovimientosDe = (metodo: Metodo) => {
    setSelectedMetodo(metodo)
    router.navigate('/')
  }

  const esqueleto = (
    <View className="flex-col w-full gap-xl pt-xl">
      {[1, 2].map((fila) => (
        <View key={fila} className="flex-row items-center gap-sm w-full">
          <View className="h-[34px] w-[90px] bg-secondary rounded-full" />
          <View className="h-xxl w-xxl bg-secondary rounded-full" />
          <View className="h-[22px] w-[100px] bg-secondary rounded-full" />
        </View>
      ))}
    </View>
  )

  const vacio = loading ? (
    esqueleto
  ) : error ? (
    <View className="w-full flex-col pt-xl pb-24 items-center">
      <Text className="text-destructive text-body font-medium text-center">Error al cargar datos</Text>
      <Pressable
        onPress={() => fetchMovimientos()}
        className="mt-4 px-6 py-3 bg-secondary rounded-full active:opacity-80"
      >
        <Text className="text-foreground font-medium">Reintentar</Text>
      </Pressable>
    </View>
  ) : (
    <View className="w-full flex-col pt-xl items-start">
      <Text className="text-muted-foreground text-body font-medium">No hay movimientos este mes</Text>
    </View>
  )

  // A esta pantalla se entra por el chip del footer, que no está si la función
  // está apagada. Igual se cubre el caso, como en el desglose por categoría: si
  // se llega con los métodos apagados, se dice dónde prenderlos en vez de
  // mostrar el desglose de algo que el perfil tiene desactivado.
  if (!metodosVisibles && !loading) {
    return (
      <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
        <View className="flex-1 px-xl pt-4xl">
          <EncabezadoDelMes mes={mes} anio={anio} total={totalMes} />
          <Text className="text-muted-foreground text-body font-normal pt-xl">
            Los métodos de pago están apagados. Se prenden en Configuraciones.
          </Text>
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
      <Alert visible={!!error} message={error || ''} type="error" />

      <FlatList
        data={metodos}
        keyExtractor={([metodo]) => metodo}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 40,
          paddingBottom: listPaddingBottom,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchMovimientos()}
            tintColor={colors.bgElevated}
          />
        }
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<EncabezadoDelMes mes={mes} anio={anio} total={totalMes} loading={loading} />}
        ListEmptyComponent={vacio}
        ItemSeparatorComponent={() => <View className="h-xl" />}
        renderItem={({ item: [metodo, info] }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${NOMBRES_METODOS[metodo]}, ver sus movimientos`}
            testID={`metodo-${metodo}`}
            className="active:opacity-80"
            onPress={() => verMovimientosDe(metodo)}
          >
            <ExpenseItem
              monto={formatearMonto(info.total)}
              titulo={NOMBRES_METODOS[metodo]}
              metodo={metodo}
            />
          </Pressable>
        )}
      />
    </SafeAreaView>
  )
}
