import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ESPACIO_PARA_EL_FOOTER_SIMPLE } from '@/features/movimientos';

/**
 * Capacidades > Métodos de pago: la página de la capacidad.
 *
 * Está vacía a propósito. La fila de Capacidades necesita su chevron, y un
 * chevron es lo único que esa fila tiene para decir que se puede entrar: no
 * puede apuntar a una ruta que no existe. Así que la página se crea primero y
 * el contenido llega después.
 *
 * Lo que va a vivir acá es lo que se configura de la capacidad —los métodos
 * de pago del usuario—, no el interruptor: ese se queda en Capacidades, porque
 * una página que fuera a la vez el interruptor y el panel obligaría a entrar
 * para apagar algo. Hoy los métodos son EF y TC, un catálogo fijo de
 * `@saldai/core` igual para todos: los propios son modelo de datos nuevo.
 *
 * Lleva el mismo encabezado que Capacidades porque es su hermana, una más
 * adentro: el título va en `text-xxl` y apagado, no en el de una pantalla raíz.
 */
export default function CapacidadMetodosScreen() {
  // La app se dibuja debajo de la barra de navegación de Android, así que el
  // footer se corre hacia arriba tanto como mida esa barra.
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24, // xl
          paddingTop: 40, // 3xl
          paddingBottom: ESPACIO_PARA_EL_FOOTER_SIMPLE + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-muted-foreground text-xxl font-normal leading-[normal]">
          Métodos de pago
        </Text>

        <View className="w-full flex-col pt-xl">
          {/*
            Decir que todavía no hay nada es parte de la página: una pantalla
            con el título solo y el resto en blanco se lee como una que no
            terminó de cargar.
          */}
          <Text className="text-muted-foreground text-detail font-normal leading-[normal]">
            Todavía no hay nada para configurar acá.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
