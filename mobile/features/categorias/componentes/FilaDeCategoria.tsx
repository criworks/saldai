import React from 'react';
import { Pressable, Text, View } from 'react-native';

export interface FilaDeCategoriaProps {
  emoji: string;
  nombre: string;
  /** Tocar la fila la abre para renombrarla. Sin esto, la fila solo se mira. */
  onPress?: () => void;
  testID?: string;
}

/**
 * Una categoría del usuario en la lista: su icono y su nombre.
 *
 * El icono va en el mismo círculo que usa `CampoDeCategoria` mientras se
 * escribe, y a propósito: confirmar no tiene que mover nada de lugar. Si las
 * dos formas se separan, la fila "salta" al guardar y parece que se guardó otra
 * cosa.
 */
export function FilaDeCategoria({
  emoji,
  nombre,
  onPress,
  testID = `categoria-${nombre}`,
}: FilaDeCategoriaProps) {
  const contenido = (
    <View className="flex-row items-center gap-md w-full py-sm" testID={testID}>
      <View className="w-xxl h-xxl rounded-full bg-secondary items-center justify-center">
        <Text className="text-body">{emoji}</Text>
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
      accessibilityLabel={`Renombrar ${nombre}`}
      className="w-full active:opacity-80"
    >
      {contenido}
    </Pressable>
  );
}
