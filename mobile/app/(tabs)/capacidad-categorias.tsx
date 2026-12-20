import type { CategoriaPropia } from '@saldai/core';
import { validarCategoriaPropia } from '@saldai/core';
import { Plus, Trash } from 'phosphor-react-native';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { Switch } from '@/components/ui/Switch';
import { colors } from '@/constants/theme';
import { dejarCategoriaRecienCreada, FilaDeCategoria, useCategorias } from '@/features/categorias';
import { CampoDeCategoria, EMOJI_POR_DEFECTO } from '@/features/movimientos';
import { usePreferencias } from '@/features/perfil';

/** Lo que se está escribiendo. `id` en `null` es una categoría nueva. */
interface EnEdicion {
  id: string | null;
  emoji: string;
  nombre: string;
}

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
 * **Editar reusa la misma fila con la que se crea**, así que confirmar no mueve
 * nada de lugar y no hay dos formas de escribir una categoría según por dónde
 * se entre. Tocar una guardada la abre ahí mismo.
 *
 * **Cancelar una edición devuelve lo que estaba**, incluso el nombre borrado
 * entero: lo escrito en la fila no es la categoría, es una propuesta de
 * cambio, y cerrarla sin guardar no puede dejar la categoría peor de lo que
 * estaba.
 *
 * **Con `nueva=1` se entró desde un movimiento a medias**: el `+` del selector
 * de la captura trae acá con la fila abierta, y la categoría que se cree queda
 * esperando a que el movimiento vuelva al foco para quedar elegida. El nombre
 * va por el buzón de `categoriaRecienCreada` y no por los params, porque la
 * flecha de volver es un `goBack()` y no admite mandarle nada a la pantalla
 * anterior.
 */
export default function CapacidadCategoriasScreen() {
  const { categoriasVisibles, guardar, guardando } = usePreferencias();
  const {
    categorias,
    cargando,
    error,
    crear,
    creando,
    errorAlCrear,
    editar,
    editando,
    eliminar,
    eliminando,
  } = useCategorias();

  // `null` es "no se está escribiendo ninguna". Una categoría a medias no se
  // guarda en ningún lado: si la pantalla se cierra, se pierde, que es lo que
  // el usuario espera de algo que todavía no confirmó.
  const [enEdicion, setEnEdicion] = useState<EnEdicion | null>(null);

  const { nueva } = useLocalSearchParams<{ nueva?: string }>();
  const vieneDeUnMovimiento = nueva === '1';

  // Se entró desde el `+` de la captura: la fila abierta es a lo que se vino, y
  // pedirle al usuario que la abra de nuevo sería un paso de más.
  useEffect(() => {
    if (vieneDeUnMovimiento) {
      setEnEdicion({ id: null, emoji: EMOJI_POR_DEFECTO, nombre: '' });
    }
  }, [vieneDeUnMovimiento]);
  // La que el usuario pidió borrar y todavía no confirmó en el diálogo.
  const [porEliminar, setPorEliminar] = useState<CategoriaPropia | null>(null);

  const original = enEdicion?.id
    ? categorias.find((categoria) => categoria.id === enEdicion.id)
    : undefined;
  // Comparado contra lo guardado y no contra "el usuario tocó una tecla":
  // escribir una letra y borrarla deja la categoría igual, y el botón tiene
  // que volver a ser el tacho.
  const modificada = !!original
    && (original.nombre !== enEdicion?.nombre || original.emoji !== enEdicion?.emoji);

  async function confirmar() {
    if (!enEdicion) return;

    // Se valida con lo mismo que valida la API, que está en core: escrito dos
    // veces, un día la app dejaría mandar algo que la API rechaza.
    const propuesta = validarCategoriaPropia(enEdicion);
    if (!propuesta.ok) return;

    if (enEdicion.id) {
      await editar({ id: enEdicion.id, categoria: propuesta.valor });
    } else {
      await crear(propuesta.valor);
      // Después del await: una que la API rechazó no es una categoría, y no
      // tiene por qué quedar elegida en el movimiento que espera.
      if (vieneDeUnMovimiento) dejarCategoriaRecienCreada(propuesta.valor.nombre);
    }
    // Se cierra recién cuando la API respondió: si se cerrara antes y el
    // guardado fallara, lo escrito desaparecería sin dejar nada.
    setEnEdicion(null);
  }

  async function confirmarBorrado() {
    if (!porEliminar) return;
    await eliminar(porEliminar.id);
    setPorEliminar(null);
    setEnEdicion(null);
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
              onPress={() => setEnEdicion({ id: null, emoji: EMOJI_POR_DEFECTO, nombre: '' })}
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
          {/* La nueva va arriba de la lista, que es donde se la está escribiendo. */}
          {enEdicion && !enEdicion.id ? (
            <CampoDeCategoria
              emoji={enEdicion.emoji}
              nombre={enEdicion.nombre}
              onEmoji={(emoji) => setEnEdicion((e) => (e ? { ...e, emoji } : e))}
              onNombre={(nombre) => setEnEdicion((e) => (e ? { ...e, nombre } : e))}
              onConfirmar={confirmar}
              onCancelar={() => setEnEdicion(null)}
              autoFocus
            />
          ) : null}

          {categorias.map((categoria) =>
            enEdicion?.id === categoria.id ? (
              // En su lugar, no debajo: la fila que se edita es la misma fila.
              <CampoDeCategoria
                key={categoria.id}
                emoji={enEdicion.emoji}
                nombre={enEdicion.nombre}
                onEmoji={(emoji) => setEnEdicion((e) => (e ? { ...e, emoji } : e))}
                onNombre={(nombre) => setEnEdicion((e) => (e ? { ...e, nombre } : e))}
                onConfirmar={confirmar}
                onCancelar={() => setEnEdicion(null)}
                onEliminar={() => setPorEliminar(categoria)}
                modificada={modificada}
                autoFocus
              />
            ) : (
              <FilaDeCategoria
                key={categoria.id}
                emoji={categoria.emoji}
                nombre={categoria.nombre}
                onPress={() =>
                  setEnEdicion({
                    id: categoria.id,
                    emoji: categoria.emoji,
                    nombre: categoria.nombre,
                  })
                }
              />
            )
          )}

          {cargando || creando || editando || eliminando ? (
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
          {!cargando && categorias.length === 0 && !enEdicion ? (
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
                onPress={() => setEnEdicion({ id: null, emoji: EMOJI_POR_DEFECTO, nombre: '' })}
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

      {/*
        Borrar una categoría no se deshace y no avisa de otra forma, así que
        pasa por el diálogo del design system, el mismo de eliminar la cuenta.
        Dice que los movimientos no se tocan porque "eliminar" al lado de una
        categoría se lee como borrar lo que está clasificado con ella.
      */}
      <ConfirmationModal
        visible={!!porEliminar}
        title={
          <Text className="text-card-foreground text-center font-['Inter'] text-body font-normal leading-[19.6px]">
            Confirma que vas a eliminar {porEliminar?.nombre}.{'\n'}Tus movimientos no se borran.
          </Text>
        }
        icon={<Trash size={24} color={colors.errorStrong} weight="regular" />}
        buttonText="Eliminar categoría"
        buttonVariant="destructive"
        onConfirm={confirmarBorrado}
        onCancel={() => setPorEliminar(null)}
      />
    </SafeAreaView>
  );
}
