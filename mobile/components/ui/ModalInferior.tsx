import { Portal } from '@rn-primitives/portal';
import React, { ReactNode, useEffect } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { spacing } from '@/constants/theme';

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
 * sacarlo de ahí hereda transformaciones que lo dejan a medio dibujar. El host
 * del portal es el último hijo del layout raíz, así que esto se dibuja sobre
 * todo lo demás, el footer incluido.
 *
 * **No es un `Modal` de React Native, y eso es a propósito.** Un `Modal` abre
 * una ventana aparte: el teclado que se abre adentro es de esa ventana, así que
 * `KeyboardProvider` —que está en el layout raíz, en la ventana de la app— no
 * lo ve. Con un modal que tiene un campo de texto eso rompía dos cosas del
 * diseño a la vez: la pantalla de atrás no se corría hacia arriba y el footer
 * no se iba, porque los dos se mueven contra la altura del teclado. Siendo una
 * capa de la misma ventana, el teclado es uno solo y todo acompaña.
 */
export function ModalInferior({
  visible,
  onCancel,
  nombre = 'modal-inferior',
  children,
}: ModalInferiorProps) {
  // El botón atrás de Android lo atendía el `Modal` con `onRequestClose`. Sin
  // ventana propia hay que escucharlo: si no, el atrás saca al usuario de la
  // pantalla con el modal todavía abierto encima.
  useEffect(() => {
    if (!visible) return;
    const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
      onCancel();
      return true;
    });
    return () => suscripcion.remove();
  }, [visible, onCancel]);

  // La hoja se apoya en el borde de abajo de la pantalla, y el teclado se
  // dibuja encima de ella (la ventana no se achica: la app es edge-to-edge).
  // Este espacio es lo que la deja apoyada sobre el teclado cuando lo hay.
  const { height: alturaTeclado } = useReanimatedKeyboardAnimation();
  const estiloEspacio = useAnimatedStyle(() => ({
    paddingBottom: Math.abs(alturaTeclado.value),
  }));

  // La hoja se apoya en el borde de la pantalla, y ahí abajo está la barra de
  // navegación de Android, que la app dibuja por debajo: con los tres botones
  // son unos 48 px tapando el final de la hoja. El espacio va en el contenido y
  // no en el contenedor para que el fondo de la hoja siga llegando al borde, en
  // vez de cortarse y dejar ver la pantalla de atrás en esa franja. Con el
  // teclado abierto la hoja va más arriba y esto queda como aire de más abajo
  // del todo, que es barato al lado de tener los botones tapados.
  const insets = useSafeAreaInsets();

  if (!visible) return null;

  return (
    <Portal name={nombre}>
      <Animated.View
        className="absolute inset-0 justify-end bg-background/60"
        style={estiloEspacio}
      >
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
        <View
          className="w-full px-[30px] pt-[30px] flex-col items-center gap-xxl rounded-t-[30px] bg-card"
          style={{ paddingBottom: spacing['3xl'] + insets.bottom }}
        >
          {children}
        </View>
      </Animated.View>
    </Portal>
  );
}
