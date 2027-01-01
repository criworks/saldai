import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { MenuItem } from '@/components/ui/MenuItem';
import { useMetodos } from '@/features/metodos';
import { usePreferencias } from '@/features/perfil';
import { ESPACIO_PARA_EL_FOOTER_SIMPLE } from '@/features/movimientos';

/**
 * General > Capacidades: lo que la app puede hacer y el usuario prende o apaga.
 *
 * Cada fila prende y apaga la capacidad con su switch, y **entra a
 * configurarla** tocando el resto de la fila, con el chevron al final para
 * decirlo. Los ajustes de una capacidad no están en esta pantalla, porque una
 * que fuera a la vez el interruptor y el panel obligaría a entrar para apagar
 * algo; pero es de acá de donde se entra.
 *
 * **Se entra con la capacidad apagada igual.** Antes no: apagarla esconde la
 * función en toda la app y un chevron hacia lo que está apagado parecía
 * prometer algo que no se cumplía. Pero la página de la capacidad es donde se
 * ve qué hay guardado y cómo quedaría configurada, y eso es justo lo que se
 * quiere mirar antes de prenderla; sacarle la entrada obligaba a prenderla
 * para poder decidir si prenderla.
 *
 * **Las tres entran**: Recurrencias a su lista de planes, y Categorías y
 * Métodos de pago a la suya, donde se arma la lista de cada una.
 *
 * **Prender Métodos de pago le crea al perfil EF y TC como métodos suyos**, la
 * primera vez y nada más. Va en los dos lugares donde está ese switch —acá y
 * en la página de la capacidad— porque es el switch el que lo decide, no la
 * pantalla: prenderlo desde acá y encontrar la lista vacía al entrar sería la
 * capacidad a medias.
 */
export default function CapacidadesScreen() {
  // La app se dibuja debajo de la barra de navegación de Android, así que el
  // footer se corre hacia arriba tanto como mida esa barra.
  const insets = useSafeAreaInsets();

  const router = useRouter();

  // Mientras carga los switches se ven apagados, que es el estado de la v1: al
  // revés aparecerían prendidos y se apagarían solos al llegar la respuesta.
  const {
    preferencias,
    categoriasVisibles,
    metodosVisibles,
    recurrenciasVisibles,
    guardar,
    guardando,
    error,
  } = usePreferencias();

  // Los dos de siempre, la primera vez que se prende la capacidad. La base lo
  // hace idempotente con una marca, así que apagar y prender no se los
  // devuelve a quien los borró.
  const { sembrar } = useMetodos();

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <Alert visible={!!error} message="No se pudieron leer tus capacidades." type="error" />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24, // xl
          paddingTop: 40, // 3xl
          paddingBottom: ESPACIO_PARA_EL_FOOTER_SIMPLE + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
      >
        <Text className="text-muted-foreground text-xxl font-normal leading-[normal]">
          Capacidades
        </Text>

        <View className="w-full flex-col gap-xl pt-xl">
          {/*
            La fila se muestra siempre que el perfil tenga la capacidad
            habilitada, aunque el usuario la tenga apagada: si desapareciera al
            apagarla no habría forma de volver a prenderla.

            `habilitado` es del plan y `activo` del usuario, así que una fila
            que no está habilitada no se muestra: no es algo que el usuario
            pueda prender.
          */}
          {preferencias.categorias.habilitado && (
            <MenuItem
              title="Categorías"
              descripcion="Organiza tus gastos en diferentes categorías."
              switchValue={categoriasVisibles}
              onSwitchChange={(activo) => guardar({ categoriasActivo: activo })}
              switchDisabled={guardando}
              onPress={() => router.push('/capacidad-categorias')}
            />
          )}
          {preferencias.metodos.habilitado && (
            <MenuItem
              title="Métodos de pago"
              descripcion="Clasifica tus movimientos según de dónde salga tu dinero."
              switchValue={metodosVisibles}
              onSwitchChange={async (activo) => {
                await guardar({ metodosActivo: activo });
                if (activo) await sembrar();
              }}
              switchDisabled={guardando}
              onPress={() => router.push('/capacidad-metodos')}
            />
          )}
          {preferencias.recurrencias.habilitado && (
            <MenuItem
              title="Recurrencias"
              descripcion="Programa la repetición de tus movimientos recurrentes."
              switchValue={recurrenciasVisibles}
              onSwitchChange={(activo) => guardar({ recurrenciasActivo: activo })}
              switchDisabled={guardando}
              onPress={() => router.push('/recurrencias')}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
