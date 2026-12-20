import { validarCategoriaPropia } from '@saldai/core';
import React, { useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';
import { Alert } from '@/components/ui/Alert';
import { ModalInferior } from '@/components/ui/ModalInferior';
import { colors } from '@/constants/theme';
import { useCategorias } from '../useCategorias';
import { CampoDeCategoria, EMOJI_POR_DEFECTO } from './CampoDeCategoria';
import { FilaDeCategoria } from './FilaDeCategoria';

interface ModalDeCategoriasProps {
  visible: boolean;
  onCerrar: () => void;
  /** La categoría recién creada, para que quede elegida en el movimiento. */
  onCreada: (nombre: string) => void;
}

/**
 * Crear una categoría sin salir del movimiento que se está escribiendo.
 *
 * Lo abre el `+` del selector de la captura. **Sube con la fila nueva ya
 * abierta**, porque eso es a lo que se abre: pedir un tap más para empezar a
 * escribir sería un paso de más.
 *
 * **Las que ya existen se ven pero no se tocan.** Están para que el usuario no
 * cree una que ya tiene, y para que vea cómo va a quedar la suya al lado de las
 * otras. Editarlas y borrarlas sigue siendo cosa de la vista completa
 * (Capacidades > Categorías): un tacho acá, encima de un movimiento a medias y
 * con el teclado arriba, es un borrado a ciegas.
 *
 * Es un modal y no una pantalla **para no perder de vista el movimiento**: se
 * sale de acá con la categoría puesta y el borrador intacto, sin navegación de
 * por medio.
 */
export function ModalDeCategorias({ visible, onCerrar, onCreada }: ModalDeCategoriasProps) {
  const { categorias, cargando, crear, creando, errorAlCrear } = useCategorias();

  const [emoji, setEmoji] = useState(EMOJI_POR_DEFECTO);
  const [nombre, setNombre] = useState('');

  function cerrar() {
    // Lo escrito a medias no se guarda en ningún lado, igual que en la vista
    // completa: si el modal se cierra, se pierde, que es lo que el usuario
    // espera de algo que no confirmó.
    setEmoji(EMOJI_POR_DEFECTO);
    setNombre('');
    onCerrar();
  }

  async function confirmar() {
    // Se valida con lo mismo que valida la API, que está en core: escrito dos
    // veces, un día la app dejaría mandar algo que la API rechaza.
    const propuesta = validarCategoriaPropia({ emoji, nombre });
    if (!propuesta.ok) return;

    await crear(propuesta.valor);
    // Después del await: una que la API rechazó no es una categoría y no tiene
    // por qué quedar elegida en el movimiento.
    onCreada(propuesta.valor.nombre);
    cerrar();
  }

  return (
    <ModalInferior visible={visible} onCancel={cerrar} nombre="modal-de-categorias">
      <View className="w-full flex-col gap-lg" testID="modal-de-categorias">
        <Text className="text-muted-foreground text-xxl font-normal leading-[normal]">
          Categorías
        </Text>

        <CampoDeCategoria
          emoji={emoji}
          nombre={nombre}
          onEmoji={setEmoji}
          onNombre={setNombre}
          onConfirmar={confirmar}
          onCancelar={cerrar}
          autoFocus
        />

        {!!errorAlCrear && <Alert visible message={errorAlCrear} type="error" />}

        {/*
          La lista va en un scroll propio y acotado: con quince categorías, la
          hoja crecería hasta tapar el movimiento, que es justo lo que este
          modal vino a evitar.
        */}
        <ScrollView
          className="w-full max-h-[240px]"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {categorias.map((categoria) => (
            // Sin `onPress`: acá solo se miran. La fila ya sabe no pintarse al
            // tocarla cuando no lleva a ningún lado.
            <FilaDeCategoria
              key={categoria.id}
              emoji={categoria.emoji}
              nombre={categoria.nombre}
            />
          ))}
        </ScrollView>

        {cargando || creando ? (
          <View className="w-full items-center">
            <ActivityIndicator color={colors.text} />
          </View>
        ) : null}
      </View>
    </ModalInferior>
  );
}
