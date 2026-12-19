import { validarCategoriaPropia } from '@saldai/core';
import { Plus } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { Switch } from '@/components/ui/Switch';
import { colors } from '@/constants/theme';
import { FilaDeCategoria, useCategorias } from '@/features/categorias';
import { CampoDeCategoria } from '@/features/movimientos';
import { usePreferencias } from '@/features/perfil';

/** Lo que se muestra en la vista vacía: cómo se ve una categoría ya usada. */
const MUESTRA = ['☕', '🏠', '🛒', '💳'];

/**
 * Capacidades > Categorías: las categorías que el usuario declara.
 *
 * **No son el catálogo de `@saldai/core`.** Ese sigue siendo lo que el parser
 * usa para adivinar a qué categoría cae lo que se escribió ("uber" →
 * Transporte); estas son las que el usuario dijo que existen, y son las que
 * esta pantalla lista. Fusionarlas obligaría a decidir qué pasa con las
 * palabras clave de una categoría renombrada.
 *
 * **Agregar no depende del switch.** El switch es la capacidad —si las
 * categorías se ven o no en el resto de la app— y armar la lista es trabajo
 * previo: pedirle al usuario que prenda algo para poder prepararlo lo obliga a
 * mostrarse una función a medio configurar.
 *
 * Renombrar reusa la misma fila con la que se crea, así que confirmar no mueve
 * nada de lugar.
 */
export default function CapacidadCategoriasScreen() {
  const { categoriasVisibles, guardar, guardando } = usePreferencias();
  const { categorias, cargando, error, crear, creando, errorAlCrear } = useCategorias();

  // `null` es "no se está escribiendo ninguna". Una categoría a medias no se
  // guarda en ningún lado: si la pantalla se cierra, se pierde, que es lo que
  // el usuario espera de algo que todavía no confirmó.
  const [nueva, setNueva] = useState<{ emoji: string; nombre: string } | null>(null);

  const propuesta = nueva ? validarCategoriaPropia(nueva) : null;

  async function confirmar() {
    // Se valida con lo mismo que valida la API, que está en core: escrito dos
    // veces, un día la app dejaría mandar algo que la API rechaza.
    if (!propuesta?.ok) return;

    await crear(propuesta.valor);
    // Se cierra recién cuando la API respondió: si se cerrara antes y el
    // guardado fallara, lo escrito desaparecería sin dejar nada.
    setNueva(null);
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <Alert visible={!!error} message="No se pudieron leer tus categorías." type="error" />
      <Alert visible={!!errorAlCrear} message={errorAlCrear ?? ''} type="error" />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24, // xl
          paddingTop: 40, // 3xl
          paddingBottom: 160, // Suficiente espacio para el footer
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between w-full">
          <Text className="text-muted-foreground text-xxl font-normal leading-[normal]">
            Categorías
          </Text>

          <View className="flex-row items-center gap-lg">
            <Pressable
              onPress={() => setNueva({ emoji: '', nombre: '' })}
              accessibilityRole="button"
              accessibilityLabel="Nueva categoría"
              testID="nueva-categoria"
              className="active:opacity-80"
            >
              <Plus size={20} color={colors.textMuted} weight="regular" />
            </Pressable>

            {/*
              El switch de la capacidad, el mismo que en Capacidades. Está acá
              también porque esta es la pantalla de la capacidad: entrar a
              configurarla y tener que volver para prenderla serían dos viajes.
            */}
            <Switch
              value={categoriasVisibles}
              onValueChange={(activo) => guardar({ categoriasActivo: activo })}
              disabled={guardando}
              accessibilityLabel="Categorías"
              testID="switch-Categorías"
            />
          </View>
        </View>

        <View className="w-full flex-col pt-xl">
          {nueva ? (
            <CampoDeCategoria
              emoji={nueva.emoji}
              nombre={nueva.nombre}
              onEmoji={(emoji) => setNueva((n) => (n ? { ...n, emoji } : n))}
              onNombre={(nombre) => setNueva((n) => (n ? { ...n, nombre } : n))}
              onConfirmar={confirmar}
              onCancelar={() => setNueva(null)}
              autoFocus
            />
          ) : null}

          {categorias.map((categoria) => (
            <FilaDeCategoria
              key={categoria.id}
              emoji={categoria.emoji}
              nombre={categoria.nombre}
            />
          ))}

          {cargando || creando ? (
            <View className="w-full items-center pt-xl">
              <ActivityIndicator color={colors.text} />
            </View>
          ) : null}

          {/*
            La vista vacía muestra para qué sirven antes de pedir que se cree
            la primera: una pantalla con un "+" y nada más no dice qué se gana
            apretándolo. Se esconde en cuanto hay una categoría o se está
            escribiendo una.
          */}
          {!cargando && categorias.length === 0 && !nueva ? (
            <View className="w-full flex-col items-center gap-xl pt-sm">
              <View className="w-full flex-col gap-lg opacity-40">
                <View className="flex-row items-center gap-md">
                  <View className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center">
                    <Plus size={16} color={colors.textMuted} weight="regular" />
                  </View>
                  {MUESTRA.map((emoji) => (
                    <View
                      key={emoji}
                      className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center"
                    >
                      <Text className="text-body">{emoji}</Text>
                    </View>
                  ))}
                </View>

                {/* Una fila de un mes, para decir dónde se va a ver la categoría. */}
                <View className="flex-row items-center gap-sm">
                  <View className="px-md py-sm rounded-full bg-secondary">
                    <Text className="text-foreground text-detail font-medium">$3.200</Text>
                  </View>
                  <View className="w-xl h-xl rounded-full bg-secondary items-center justify-center">
                    <Text className="text-detail">☕</Text>
                  </View>
                  <Text className="text-muted-foreground text-detail">capuchino de paseo</Text>
                </View>
              </View>

              <Text className="text-muted-foreground text-detail font-normal text-center">
                Organiza tus gastos en diferentes categorías.
              </Text>

              <Pressable
                onPress={() => setNueva({ emoji: '', nombre: '' })}
                accessibilityRole="button"
                accessibilityLabel="Nueva categoría"
                testID="nueva-categoria-vacia"
                className="flex-row items-center gap-sm active:opacity-80"
              >
                <Plus size={16} color={colors.text} weight="regular" />
                <Text className="text-foreground text-md font-normal">Nueva categoría</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
