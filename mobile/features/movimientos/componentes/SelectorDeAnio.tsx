import React from 'react'
import { Pressable, Text, View } from 'react-native'
import { ModalInferior } from '@/components/ui/ModalInferior'

export interface SelectorDeAnioProps {
  visible: boolean
  /** El año que se está mirando: va más grande y en blanco. */
  anio: number
  /** Los elegibles, del más viejo al más nuevo (ver `aniosDisponibles`). */
  anios: number[]
  onElegir: (anio: number) => void
  onCancel: () => void
}

/**
 * La hoja que elige el año, desde la vista de meses.
 *
 * Es una lista y no una rueda nativa porque la ventana es fija y corta: los
 * siete años entran sin scroll, así que el año que se busca se ve sin arrastrar
 * nada. Una rueda además arrastra el problema de siempre, que es decidir si el
 * año "elegido" es el que quedó al centro o el que se tocó.
 */
export function SelectorDeAnio({ visible, anio, anios, onElegir, onCancel }: SelectorDeAnioProps) {
  return (
    <ModalInferior visible={visible} onCancel={onCancel} nombre="selector-de-anio">
      {/*
        Los 16px del diseño entre año y año quedan repartidos: 8 de separación
        más los 4 de padding de cada fila. Sin ese padding el área que se puede
        tocar es la altura del texto, que son 22px.
      */}
      <View className="flex-col items-center gap-sm w-full">
        {anios.map((candidato) => {
          const elegido = candidato === anio
          return (
            <Pressable
              key={candidato}
              onPress={() => onElegir(candidato)}
              accessibilityRole="button"
              accessibilityState={{ selected: elegido }}
              accessibilityLabel={String(candidato)}
              className="px-xl py-xs active:opacity-80"
            >
              <Text
                className={
                  elegido
                    ? 'text-foreground text-title font-normal'
                    : 'text-muted-foreground text-subtitle font-normal'
                }
              >
                {candidato}
              </Text>
            </Pressable>
          )
        })}
      </View>
    </ModalInferior>
  )
}
