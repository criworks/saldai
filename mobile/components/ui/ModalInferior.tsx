import { Portal } from '@rn-primitives/portal';
import React, { ReactNode } from 'react';
import { Modal, Pressable, View } from 'react-native';

interface ModalInferiorProps {
  visible: boolean;
  /** Tocar fuera. Es la única salida que tiene que existir siempre. */
  onCancel: () => void;
  /** Para distinguir dos portales montados a la vez. */
  nombre?: string;
  children: ReactNode;
}

/**
 * La hoja que sube desde abajo: el contenedor de los modales de la app.
 *
 * El fondo, el borde redondeado de arriba y el tocar-fuera-para-cerrar estaban
 * escritos dentro de `ConfirmationModal`, que es un modal con un contenido fijo
 * —icono, texto y un botón—. Al aparecer el segundo (las categorías desde la
 * captura) la alternativa era copiar esas clases, y entonces los dos modales se
 * verían distinto el día que una cambie.
 *
 * Va por un `Portal` porque el modal se abre desde adentro de una pantalla que
 * puede estar dentro de un `ScrollView` o animándose con el teclado, y sin
 * sacarlo de ahí hereda transformaciones que lo dejan a medio dibujar.
 */
export function ModalInferior({
  visible,
  onCancel,
  nombre = 'modal-inferior',
  children,
}: ModalInferiorProps) {
  if (!visible) return null;

  return (
    <Portal name={nombre}>
      <Modal
        visible={visible}
        transparent
        animationType="fade"
        onRequestClose={onCancel}
        statusBarTranslucent
      >
        <View className="flex-1 justify-end bg-background/60">
          {/*
            Tocar fuera cancela. Lleva rol y etiqueta porque si no, para un
            lector de pantalla el diálogo no tiene salida: el único otro botón
            puede ser el que confirma.
          */}
          <Pressable
            className="absolute inset-0"
            onPress={onCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancelar"
            testID="modal-cancelar"
          />
          <View className="w-full px-[30px] pt-[30px] pb-10 flex-col items-center gap-xxl rounded-t-[30px] bg-card">
            {children}
          </View>
        </View>
      </Modal>
    </Portal>
  );
}
