import type { MetodoPropio } from '@saldai/core';
import { validarMetodoPropio } from '@saldai/core';
import { Plus, Trash } from 'phosphor-react-native';
import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert } from '@/components/ui/Alert';
import { ConfirmationModal } from '@/components/ui/ConfirmationModal';
import { Switch } from '@/components/ui/Switch';
import { colors } from '@/constants/theme';
import { CampoDeMetodo, FilaDeMetodo, useMetodos } from '@/features/metodos';
import { usePreferencias } from '@/features/perfil';
import { ESPACIO_PARA_EL_FOOTER_SIMPLE } from '@/features/movimientos';

/** Lo que se está escribiendo. `id` en `null` es un método nuevo. */
interface EnEdicion {
  id: string | null;
  codigo: string;
  nombre: string;
}

/** Lo que se muestra en la vista vacía: cómo se ve un método ya usado. */
const MUESTRA = ['EF', 'TC', 'G6', 'BS'];

/**
 * Capacidades > Métodos de pago: los métodos que el usuario declara.
 *
 * Es la gemela de Categorías y funciona igual —agregar no depende del switch,
 * editar reusa la misma fila con la que se crea, y cancelar devuelve lo que
 * estaba—, con dos diferencias que vienen del dominio:
 *
 * **Un método es dos caracteres más un nombre largo, y no lleva emoji.** Los
 * dos caracteres son lo que se ve en la burbuja, lo que se escribe en la línea
 * de captura y **lo que el movimiento guarda**: por eso la burbuja es un campo
 * de texto y no el botón que abre el teclado de emojis.
 *
 * **EF y TC ya no son un catálogo fijo: son dos métodos del usuario.** Se le
 * crean la primera vez que prende la capacidad, con sus códigos de siempre,
 * así que los movimientos ya registrados siguen calzando sin reescribir
 * ninguno. La siembra la decide la base por una marca en `preferencias`:
 * quien los borró y vuelve a prender el switch no se los encuentra de vuelta.
 */
export default function CapacidadMetodosScreen() {
  // La app se dibuja debajo de la barra de navegación de Android, así que el
  // footer se corre hacia arriba tanto como mida esa barra.
  const insets = useSafeAreaInsets();

  const { metodosVisibles, guardar, guardando } = usePreferencias();
  const {
    metodos,
    cargando,
    error,
    crear,
    creando,
    errorAlCrear,
    editar,
    editando,
    eliminar,
    eliminando,
    sembrar,
    sembrando,
  } = useMetodos();

  // `null` es "no se está escribiendo ninguno". Un método a medias no se
  // guarda en ningún lado: si la pantalla se cierra, se pierde, que es lo que
  // el usuario espera de algo que todavía no confirmó.
  const [enEdicion, setEnEdicion] = useState<EnEdicion | null>(null);
  // El que el usuario pidió borrar y todavía no confirmó en el diálogo.
  const [porEliminar, setPorEliminar] = useState<MetodoPropio | null>(null);

  const original = enEdicion?.id
    ? metodos.find((metodo) => metodo.id === enEdicion.id)
    : undefined;
  // Comparado contra lo guardado y no contra "el usuario tocó una tecla":
  // escribir una letra y borrarla deja el método igual, y el botón tiene que
  // volver a ser el tacho.
  const modificado = !!original
    && (original.nombre !== enEdicion?.nombre || original.codigo !== enEdicion?.codigo);

  async function confirmar() {
    if (!enEdicion) return;

    // Se valida con lo mismo que valida la API, que está en core: escrito dos
    // veces, un día la app dejaría mandar algo que la API rechaza.
    const propuesta = validarMetodoPropio(enEdicion);
    if (!propuesta.ok) return;

    if (enEdicion.id) {
      await editar({ id: enEdicion.id, metodo: propuesta.valor });
    } else {
      await crear(propuesta.valor);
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

  /**
   * Prender la capacidad es el momento en que los dos de siempre pasan a ser
   * del usuario, y por eso la siembra va acá y no en la primera lectura: antes
   * de prenderla no hay ninguna pantalla que los use, y crearlos igual le
   * dejaría la lista llena a quien solo entró a mirar.
   */
  async function cambiarSwitch(activo: boolean) {
    await guardar({ metodosActivo: activo });
    if (activo) await sembrar();
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <Alert visible={!!error} message="No se pudieron leer tus métodos de pago." type="error" />
      <Alert visible={!!errorAlCrear} message={errorAlCrear ?? ''} type="error" />

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: 24, // xl
          paddingTop: 40, // 3xl
          paddingBottom: ESPACIO_PARA_EL_FOOTER_SIMPLE + insets.bottom,
        }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View className="flex-row items-center justify-between w-full">
          <Text className="text-muted-foreground text-xxl font-normal leading-[normal]">
            Métodos de pago
          </Text>

          <View className="flex-row items-center gap-lg">
            <Pressable
              onPress={() => setEnEdicion({ id: null, codigo: '', nombre: '' })}
              accessibilityRole="button"
              accessibilityLabel="Nuevo método"
              testID="nuevo-metodo"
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
              value={metodosVisibles}
              onValueChange={cambiarSwitch}
              disabled={guardando || sembrando}
              accessibilityLabel="Métodos de pago"
              testID="switch-Métodos de pago"
            />
          </View>
        </View>

        <View className="w-full flex-col pt-xl">
          {/* El nuevo va arriba de la lista, que es donde se lo está escribiendo. */}
          {enEdicion && !enEdicion.id ? (
            <CampoDeMetodo
              codigo={enEdicion.codigo}
              nombre={enEdicion.nombre}
              onCodigo={(codigo) => setEnEdicion((e) => (e ? { ...e, codigo } : e))}
              onNombre={(nombre) => setEnEdicion((e) => (e ? { ...e, nombre } : e))}
              onConfirmar={confirmar}
              onCancelar={() => setEnEdicion(null)}
              autoFocus
            />
          ) : null}

          {metodos.map((metodo) =>
            enEdicion?.id === metodo.id ? (
              // En su lugar, no debajo: la fila que se edita es la misma fila.
              <CampoDeMetodo
                key={metodo.id}
                codigo={enEdicion.codigo}
                nombre={enEdicion.nombre}
                onCodigo={(codigo) => setEnEdicion((e) => (e ? { ...e, codigo } : e))}
                onNombre={(nombre) => setEnEdicion((e) => (e ? { ...e, nombre } : e))}
                onConfirmar={confirmar}
                onCancelar={() => setEnEdicion(null)}
                onEliminar={() => setPorEliminar(metodo)}
                modificado={modificado}
                autoFocus
              />
            ) : (
              <FilaDeMetodo
                key={metodo.id}
                codigo={metodo.codigo}
                nombre={metodo.nombre}
                onPress={() =>
                  setEnEdicion({
                    id: metodo.id,
                    codigo: metodo.codigo,
                    nombre: metodo.nombre,
                  })
                }
              />
            )
          )}

          {cargando || creando || editando || eliminando || sembrando ? (
            <View className="w-full items-center pt-xl">
              <ActivityIndicator color={colors.text} />
            </View>
          ) : null}

          {/*
            La vista vacía muestra para qué sirven antes de pedir que se cree
            el primero: una pantalla con un "+" y nada más no dice qué se gana
            apretándolo. Se esconde en cuanto hay un método o se está
            escribiendo uno.
          */}
          {!cargando && metodos.length === 0 && !enEdicion ? (
            <View className="w-full flex-col items-center gap-xl pt-sm">
              <View className="w-full flex-col gap-lg opacity-40">
                <View className="flex-row items-center gap-md">
                  <View className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center">
                    <Plus size={16} color={colors.textMuted} weight="regular" />
                  </View>
                  {MUESTRA.map((codigo) => (
                    <View
                      key={codigo}
                      className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center"
                    >
                      <Text className="text-muted-foreground text-detail font-medium">{codigo}</Text>
                    </View>
                  ))}
                </View>

                {/* Una fila de un mes, para decir dónde se va a ver el método. */}
                <View className="flex-row items-center gap-sm">
                  <View className="px-md py-sm rounded-full bg-secondary">
                    <Text className="text-foreground text-detail font-medium">$420.000</Text>
                  </View>
                  <View className="w-xl h-xl rounded-full bg-secondary items-center justify-center">
                    <Text className="text-muted-foreground text-[10px] font-medium">TC</Text>
                  </View>
                  <Text className="text-muted-foreground text-detail">arriendo del mes</Text>
                </View>
              </View>

              <Text className="text-muted-foreground text-detail font-normal text-center">
                Separa tus gastos según con qué los pagaste.
              </Text>

              <Pressable
                onPress={() => setEnEdicion({ id: null, codigo: '', nombre: '' })}
                accessibilityRole="button"
                accessibilityLabel="Nuevo método"
                testID="nuevo-metodo-vacio"
                className="flex-row items-center gap-sm active:opacity-80"
              >
                <Plus size={16} color={colors.text} weight="regular" />
                <Text className="text-foreground text-md font-normal">Nuevo método</Text>
              </Pressable>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/*
        Borrar un método no se deshace y no avisa de otra forma, así que pasa
        por el diálogo del design system, el mismo de eliminar la cuenta. Dice
        que los movimientos no se tocan porque "eliminar" al lado de un método
        se lee como borrar lo que está pagado con él.
      */}
      <ConfirmationModal
        visible={!!porEliminar}
        title={
          <Text className="text-card-foreground text-center font-['Inter'] text-body font-normal leading-[19.6px]">
            Confirma que vas a eliminar {porEliminar?.nombre}.{'\n'}Tus movimientos no se borran.
          </Text>
        }
        icon={<Trash size={24} color={colors.errorStrong} weight="regular" />}
        buttonText="Eliminar método"
        buttonVariant="destructive"
        onConfirm={confirmarBorrado}
        onCancel={() => setPorEliminar(null)}
      />
    </SafeAreaView>
  );
}
