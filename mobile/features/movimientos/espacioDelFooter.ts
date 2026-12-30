/**
 * Cuánto espacio libre deja abajo una lista para que su última fila quede por
 * encima del footer.
 *
 * El footer está en `position: absolute`, así que no empuja el contenido: lo
 * tapa. Y su degradado es una vista más, de modo que lo que queda debajo no se
 * puede tocar aunque asome entre el fade — era el último movimiento del mes,
 * visible pero muerto. Por eso el número no es "el alto del footer" sino el
 * alto más aire: la última fila tiene que terminar arriba del degradado, no
 * adentro.
 *
 * El footer más alto es el del listado con las burbujas de categoría: ~190 más
 * el inset de abajo, que las pantallas le suman aparte.
 */
export const ESPACIO_PARA_EL_FOOTER = 240
