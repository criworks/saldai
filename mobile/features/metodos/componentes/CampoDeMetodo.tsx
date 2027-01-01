import { normalizarCodigoDeMetodo } from '@saldai/core';
import { Check, Trash, X } from 'phosphor-react-native';
import React, { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { Input } from '@/components/ui/Input';
import { colors } from '@/constants/theme';

/** Los dos caracteres entran en el círculo; un tercero no se vería entero. */
export const LARGO_DEL_CODIGO = 2;

/** Lo que el campo deja escribir: lo que el check de la base acepta. */
const SOLO_CODIGO = /[^A-Z0-9]/g;

export interface CampoDeMetodoProps {
  /** Los dos caracteres de la burbuja. Puede estar vacío mientras se escribe. */
  codigo: string;
  onCodigo: (codigo: string) => void;
  nombre: string;
  onNombre: (nombre: string) => void;
  /** El check. No se llama sin código o sin nombre. */
  onConfirmar: () => void;
  /** La "x": cancela, tanto el alta como la edición. */
  onCancelar: () => void;
  /**
   * El tacho. Solo en un método que ya existe: es lo que distingue editar de
   * agregar. Sin esto la fila es de alta y no muestra tacho nunca.
   */
  onEliminar?: () => void;
  /**
   * En edición, si el usuario ya cambió algo. El tacho pasa a ser el check,
   * porque mientras no tocó nada lo único que puede querer hacer con un método
   * ya guardado es borrarlo.
   */
  modificado?: boolean;
  /** Al aparecer, el teclado ya abierto sobre el nombre. */
  autoFocus?: boolean;
  testID?: string;
}

/**
 * La fila de un método mientras se crea o se edita: la burbuja, el nombre
 * largo y los dos botones de la derecha.
 *
 * Es la gemela de `CampoDeCategoria` y se comporta igual —ocupa el lugar de la
 * fila que va a ser, el tacho deja su lugar al check en cuanto hay algo que
 * guardar, y sin nombre no se guarda—, con una diferencia de fondo: **la
 * burbuja no es un emoji sino dos caracteres que escribe el usuario**.
 *
 * Por eso acá el círculo **sí es un campo de texto** y se comporta como tal,
 * al revés que el del emoji, que esconde el caret para leerse como un botón:
 * ahí el teclado era un rodeo para elegir un emoji, y acá es donde de verdad
 * se escribe. Lo que entra se fuerza a mayúsculas y se filtra a letras y
 * números, que es lo que acepta el check de la base y lo que no choca con los
 * delimitadores de la línea de captura.
 */
export function CampoDeMetodo({
  codigo,
  onCodigo,
  nombre,
  onNombre,
  onConfirmar,
  onCancelar,
  onEliminar,
  modificado = false,
  autoFocus = false,
  testID = 'campo-de-metodo',
}: CampoDeMetodoProps) {
  const campoDeCodigo = useRef<TextInput>(null);
  const [escribiendoCodigo, setEscribiendoCodigo] = useState(false);

  const sePuedeGuardar = nombre.trim().length > 0 && codigo.length === LARGO_DEL_CODIGO;
  const muestraTacho = !!onEliminar && !modificado;

  function confirmar() {
    if (!sePuedeGuardar) return;
    onConfirmar();
  }

  return (
    <View className="flex-row items-center gap-md w-full py-sm" testID={testID}>
      <Pressable
        onPress={() => campoDeCodigo.current?.focus()}
        accessibilityRole="button"
        accessibilityLabel="Los dos caracteres del método"
        testID={`${testID}-codigo-area`}
        className={`w-xxl h-xxl rounded-full items-center justify-center active:opacity-80 ${
          escribiendoCodigo ? 'bg-foreground' : 'bg-secondary'
        }`}
      >
        <Input
          ref={campoDeCodigo}
          variante="sin-fondo"
          value={codigo}
          onChangeText={(texto) =>
            onCodigo(normalizarCodigoDeMetodo(texto).replace(SOLO_CODIGO, '').slice(0, LARGO_DEL_CODIGO))
          }
          onFocus={() => setEscribiendoCodigo(true)}
          onBlur={() => setEscribiendoCodigo(false)}
          maxLength={LARGO_DEL_CODIGO}
          selectTextOnFocus
          autoCorrect={false}
          autoCapitalize="characters"
          returnKeyType="next"
          onSubmitEditing={confirmar}
          accessibilityLabel="Los dos caracteres del método"
          testID={`${testID}-codigo`}
          className={`text-detail font-medium text-center w-full ${
            escribiendoCodigo ? 'text-background' : 'text-muted-foreground'
          }`}
        />
      </Pressable>

      <Input
        variante="sin-fondo"
        value={nombre}
        onChangeText={onNombre}
        placeholder="Por ejemplo, Efectivo"
        autoFocus={autoFocus}
        autoCorrect={false}
        // Los métodos se muestran capitalizados ("Efectivo", "Cuenta
        // Santander"), así que el teclado arranca en mayúscula.
        autoCapitalize="sentences"
        returnKeyType="done"
        onSubmitEditing={confirmar}
        accessibilityLabel="Nombre del método"
        testID={`${testID}-nombre`}
        className="text-md flex-1"
      />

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
          accessibilityLabel="Guardar el método"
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
