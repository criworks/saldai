import type { CategoriaPropia } from '@saldai/core';
import { Plus } from 'phosphor-react-native';
import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { colors, spacing } from '@/constants/theme';
import { emojiDeCategoria } from '@/features/categorias';

interface CategorySelectorProps {
  /**
   * Las categorías que el usuario declaró, en su orden. Es lo único que se
   * ofrece: el catálogo fijo que traía la app se deprecó, así que acá no
   * aparece ninguna categoría que él no haya creado.
   */
  categorias: readonly CategoriaPropia[];
  /** La categoría que el usuario confirmó. Vacía mientras no toque ninguna. */
  selectedCategory: string;
  onSelectCategory: (category: string) => void;
  /**
   * La categoría que el parser deduce de lo que se va escribiendo. Se muestra
   * atenuada mientras no haya una confirmada, y un tap sobre ella la confirma.
   */
  inferredCategory?: string;
  /**
   * El `+`: lleva a crear una categoría nueva. Sin esto el botón no se dibuja,
   * que es lo que necesita el playground, donde no hay a dónde navegar.
   */
  onNuevaCategoria?: () => void;
}

/** Cómo se ve cada burbuja: confirmada, sugerida por el parser o ninguna. */
export type EstadoCategoria = 'confirmada' | 'sugerida' | 'normal';

export function estadoDeCategoria(
  categoria: string,
  confirmada: string,
  inferida?: string,
): EstadoCategoria {
  if (confirmada === categoria) return 'confirmada';
  // La sugerencia solo se muestra mientras el usuario no haya elegido: una vez
  // que confirma algo, la inferencia deja de importar. Antes esto se preguntaba
  // mirando si lo confirmado estaba en el catálogo, así que con una categoría
  // del usuario la sugerencia seguía encendida al lado de la elegida.
  if (!confirmada && inferida === categoria) return 'sugerida';
  return 'normal';
}

const FONDO: Record<EstadoCategoria, string> = {
  confirmada: 'bg-white',
  sugerida: 'bg-white/30',
  normal: 'bg-secondary',
};

export function CategorySelector({
  categorias,
  selectedCategory,
  onSelectCategory,
  inferredCategory,
  onNuevaCategoria,
}: CategorySelectorProps) {
  return (
    /*
      La fila sangra el padding derecho de la pantalla: las burbujas scrollean
      hasta el borde del dispositivo en vez de frenar 24px antes, que es lo que
      deja ver una más. En reposo no se nota, porque ese mismo margen se lo
      devuelve el `paddingRight` del contenido.
    */
    <View className="flex-row items-center justify-end mb-xl -mr-xl">
      {/*
        Agrega una categoría sin perder el movimiento que se está escribiendo.
        Antes este botón limpiaba la elección; eso lo hace tocar la burbuja
        confirmada, que ya la suelta y devuelve la sugerencia del parser, así
        que no se perdió nada y el `+` significa lo que dibuja.
      */}
      {!!onNuevaCategoria && (
        <Pressable
          className="bg-secondary rounded-full items-center justify-center w-xxl h-xxl mr-md active:opacity-80"
          onPress={onNuevaCategoria}
          accessibilityRole="button"
          accessibilityLabel="Nueva categoría"
          testID="categoria-nueva"
        >
          <Plus size={16} color={colors.textMuted} />
        </Pressable>
      )}

      {/*
        `shrink`: sin esto el scroll mide lo que mide su contenido y no se
        achica —en React Native `flexShrink` es 0 por defecto—, así que al pasar
        de unas pocas categorías la fila desbordaba y el `+`, que está a su
        izquierda, se iba de la pantalla. Encogido al espacio que queda, el `+`
        se planta ahí y lo que scrollea son las burbujas.
      */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ alignItems: 'center', paddingRight: spacing.xl }}
        className="grow-0 shrink"
      >
        {categorias.map(({ id, nombre }, index, arr) => {
          const estado = estadoDeCategoria(nombre, selectedCategory, inferredCategory);
          const isLast = index === arr.length - 1;
          return (
            <Pressable
              key={id}
              // Tocar la confirmada la suelta y vuelve a la sugerencia; tocar
              // cualquier otra, la sugerida incluida, la confirma.
              onPress={() => onSelectCategory(estado === 'confirmada' ? '' : nombre)}
              accessibilityRole="button"
              accessibilityLabel={estado === 'sugerida' ? `${nombre}, sugerida` : nombre}
              accessibilityState={{ selected: estado === 'confirmada' }}
              testID={`categoria-${nombre}`}
              className={`rounded-full items-center justify-center w-xxl h-xxl ${!isLast ? 'mr-md' : ''} ${FONDO[estado]} active:opacity-80`}
            >
              <Text className="text-menu">{emojiDeCategoria(nombre, categorias)}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}
