import React from 'react';
import { Pressable, Text, View } from 'react-native';

export interface FilaDeMetodoProps {
  /** Los dos caracteres de la burbuja. */
  codigo: string;
  nombre: string;
  /** Tocar la fila la abre para editarla. Sin esto, la fila solo se mira. */
  onPress?: () => void;
  testID?: string;
}

/**
 * Un método de pago del usuario en la lista: su burbuja y su nombre largo.
 *
 * La burbuja lleva **dos caracteres** y no un emoji, que es lo que distingue a
 * un método de una categoría: son los mismos dos que se escriben en la línea
 * de captura y los que el movimiento guarda, así que la fila muestra
 * exactamente lo que hay que escribir.
 *
 * El círculo es el mismo que usa `CampoDeMetodo` mientras se escribe, y a
 * propósito: confirmar no tiene que mover nada de lugar. Si las dos formas se
 * separan, la fila "salta" al guardar y parece que se guardó otra cosa.
 */
export function FilaDeMetodo({
  codigo,
  nombre,
  onPress,
  testID = `metodo-${codigo}`,
}: FilaDeMetodoProps) {
  const contenido = (
    <View className="flex-row items-center gap-md w-full py-sm" testID={testID}>
      <View className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center">
        <Text className="text-muted-foreground text-detail font-medium leading-[normal]">
          {codigo}
        </Text>
      </View>
      <Text className="text-muted-foreground text-md font-normal leading-[normal] flex-1">
        {nombre}
      </Text>
    </View>
  );

  // Sin `onPress` la fila no se pinta al tocarla: un `active:opacity-80` que no
  // lleva a nada se lee como un control roto.
  if (!onPress) return contenido;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Editar ${nombre}`}
      className="w-full active:opacity-80"
    >
      {contenido}
    </Pressable>
  );
}
