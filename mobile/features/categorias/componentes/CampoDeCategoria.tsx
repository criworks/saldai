import { Check, Trash, X } from 'phosphor-react-native';
import React, { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Input } from '@/components/ui/Input';
import { colors } from '@/constants/theme';
import { soloElUltimoEmoji } from '@/lib/emoji';

/** El icono con el que nace una categoría, hasta que el usuario elija otro. */
export const EMOJI_POR_DEFECTO = '💸';

export interface CampoDeCategoriaProps {
  /** El icono. Nunca vacío: una categoría nueva nace con el default. */
  emoji: string;
  onEmoji: (emoji: string) => void;
  nombre: string;
  onNombre: (nombre: string) => void;
  /** El check. No se llama con el nombre vacío. */
  onConfirmar: () => void;
  /** La "x": cancela, tanto el alta como la edición. */
  onCancelar: () => void;
  /**
   * El tacho. Solo en una categoría que ya existe: es lo que distingue editar
   * de agregar. Sin esto la fila es de alta y no muestra tacho nunca.
   */
  onEliminar?: () => void;
  /**
   * En edición, si el usuario ya cambió algo. El tacho pasa a ser el check,
   * porque mientras no tocó nada lo único que puede querer hacer con una
   * categoría que ya está guardada es borrarla.
   */
  modificada?: boolean;
  /** Al aparecer, el teclado ya abierto sobre el nombre. */
  autoFocus?: boolean;
  testID?: string;
}

/**
 * La fila de una categoría mientras se crea o se edita: el emoji, el nombre y
 * los dos botones de la derecha.
 *
 * Ocupa el lugar de la fila que va a ser, con su misma forma —el icono en su
 * círculo y el nombre al lado—, así que la lista no se reacomoda al confirmar.
 * Por eso el nombre va `sin-fondo` y no como campo de formulario: lo que se
 * escribe tiene que verse igual que lo que queda escrito.
 *
 * **Qué botones muestra, y por qué:**
 *
 * - Agregando: la "x" cancela y el **check** guarda.
 * - Editando y sin tocar nada: la "x" cierra y el **tacho** borra. El check no
 *   va porque no hay nada que guardar, y un botón de guardar que no guarda
 *   nada deja al usuario sin saber si pasó algo.
 * - Editando y con algo cambiado: el tacho **se convierte en check**. Son la
 *   misma posición a propósito: es el botón de "y ahora qué hago con esto", y
 *   con un cambio escrito lo que se quiere es guardarlo, no borrar la
 *   categoría entera.
 *
 * **Sin nombre no se guarda.** El check queda atenuado y no llama a nada: una
 * categoría sin nombre no se puede ni listar ni escribir en la captura. Al
 * cancelar una edición, quien use el componente devuelve el nombre que estaba.
 *
 * **El teclado de emojis no se puede abrir desde el código.** React Native no
 * expone ningún `keyboardType` que lo pida y ni iOS ni Android tienen API
 * pública para eso: tocar el icono abre el teclado del sistema y el usuario
 * cambia al de emojis con la tecla de la barra. Lo que sí se controla es que
 * **no se vea como un campo de texto**: el caret va oculto, el texto centrado y
 * el círculo se pinta blanco mientras está activo, así se lee como el botón que
 * es. Y lo que entra se filtra: todo lo que no sea emoji se descarta en
 * silencio y de lo que queda se guarda el primero, porque el icono es uno. La
 * alternativa, que sí abriría directo en emojis, es un selector propio en vez
 * del teclado del sistema.
 */
export function CampoDeCategoria({
  emoji,
  onEmoji,
  nombre,
  onNombre,
  onConfirmar,
  onCancelar,
  onEliminar,
  modificada = false,
  autoFocus = false,
  testID = 'campo-de-categoria',
}: CampoDeCategoriaProps) {
  const campoDeEmoji = useRef<TextInput>(null);
  const [eligiendoEmoji, setEligiendoEmoji] = useState(false);

  const sePuedeGuardar = nombre.trim().length > 0;
  // El tacho solo existe sobre algo ya guardado, y deja su lugar al check en
  // cuanto hay un cambio que guardar.
  const muestraTacho = !!onEliminar && !modificada;

  function confirmar() {
    if (!sePuedeGuardar) return;
    onConfirmar();
  }

  return (
    <View className="flex-row items-center gap-md w-full py-sm" testID={testID}>
      <Pressable
        onPress={() => campoDeEmoji.current?.focus()}
        accessibilityRole="button"
        accessibilityLabel="Icono de la categoría"
        testID={`${testID}-emoji-area`}
        className={`w-xxl h-xxl rounded-full items-center justify-center active:opacity-80 ${
          eligiendoEmoji ? 'bg-foreground' : 'bg-secondary'
        }`}
      >
        <Input
          ref={campoDeEmoji}
          variante="sin-fondo"
          value={emoji}
          onChangeText={(texto) => onEmoji(soloElUltimoEmoji(texto) || emoji)}
          onFocus={() => setEligiendoEmoji(true)}
          onBlur={() => setEligiendoEmoji(false)}
          // No es un campo de texto para quien lo mira: sin caret y centrado se
          // lee como el botón que es.
          caretHidden
          selectTextOnFocus
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="done"
          onSubmitEditing={confirmar}
          accessibilityLabel="Icono de la categoría"
          testID={`${testID}-emoji`}
          className="text-body text-center w-full"
        />
      </Pressable>

      <Input
        variante="sin-fondo"
        value={nombre}
        onChangeText={onNombre}
        placeholder="Por ejemplo, Esenciales"
        autoFocus={autoFocus}
        autoCorrect={false}
        // Las categorías se muestran capitalizadas ("Mercado", "Básicos"), así
        // que el teclado arranca en mayúscula en vez de pedir el shift.
        autoCapitalize="sentences"
        returnKeyType="done"
        onSubmitEditing={confirmar}
        accessibilityLabel="Nombre de la categoría"
        testID={`${testID}-nombre`}
        className="text-md flex-1"
      />

      {/*
        Los dos botones van al final de la fila y fuera del campo: `sin-fondo`
        no tiene caja donde meterlos, y en el borde es donde cae el pulgar.
      */}
      <Pressable
        onPress={onCancelar}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel="Cancelar"
        testID={`${testID}-cancelar`}
        className="active:opacity-60"
      >
        <X size={18} color={colors.textMuted} weight="bold" />
      </Pressable>

      {muestraTacho ? (
        <Pressable
          onPress={onEliminar}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityLabel={`Eliminar ${nombre}`}
          testID={`${testID}-eliminar`}
          className="active:opacity-60"
        >
          <Trash size={18} color={colors.errorStrong} weight="regular" />
        </Pressable>
      ) : (
        <Pressable
          onPress={confirmar}
          disabled={!sePuedeGuardar}
          accessibilityRole="button"
          accessibilityState={{ disabled: !sePuedeGuardar }}
          accessibilityLabel="Guardar la categoría"
          testID={`${testID}-confirmar`}
          className={`w-xl h-xl rounded-full bg-foreground items-center justify-center ${
            sePuedeGuardar ? 'active:opacity-80' : 'opacity-40'
          }`}
        >
          <Check size={14} color={colors.bg} weight="bold" />
        </Pressable>
      )}
    </View>
  );
}
