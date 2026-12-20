import React, { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { ModalInferior } from './ModalInferior';

interface ConfirmationModalProps {
  visible: boolean;
  title: string | ReactNode;
  icon: ReactNode;
  buttonText: string;
  buttonVariant?: 'default' | 'destructive';
  onConfirm: () => void;
  onCancel: () => void;
}

/**
 * El diálogo de confirmar: un icono, una frase y un solo botón.
 *
 * La hoja que lo contiene es `ModalInferior`, compartida con los demás modales,
 * así que acá queda solo lo que este diálogo tiene de propio.
 */
export function ConfirmationModal({
  visible,
  title,
  icon,
  buttonText,
  buttonVariant = 'default',
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  return (
    <ModalInferior visible={visible} onCancel={onCancel} nombre="confirmation-modal">
      <View className="flex-col items-center gap-lg w-full">
        <View className="h-4xl px-3 items-center justify-center rounded-full bg-muted">
          <View className="w-xl h-xl overflow-hidden items-center justify-center">{icon}</View>
        </View>

        <Text className="text-card-foreground text-center font-['Inter'] text-body font-normal leading-[19.6px]">
          {title}
        </Text>
      </View>

      <Pressable
        onPress={onConfirm}
        className={`flex h-[56px] px-xl py-lg justify-center items-center rounded-lg w-full active:opacity-80 ${
          buttonVariant === 'destructive' ? 'bg-destructive' : 'bg-foreground'
        }`}
      >
        <Text
          className={`font-['Inter'] text-body font-semibold leading-normal ${
            buttonVariant === 'destructive' ? 'text-destructive-foreground' : 'text-background'
          }`}
        >
          {buttonText}
        </Text>
      </Pressable>
    </ModalInferior>
  );
}
