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
 * **Las pantallas le suman `insets.bottom`**, y eso no es decoración: en
 * Android la app se dibuja debajo de la barra de navegación del sistema
 * (`edgeToEdgeEnabled`), así que el footer se corre hacia arriba tanto como
 * mida esa barra. Un número fijo alcanzaba con gestos (unos 24 px) y dejaba la
 * última fila tapada con los tres botones (unos 48).
 */

/**
 * El footer de una pantalla sin las filas del mes: 24 de padding arriba, la
 * fila de iconos de 48, y 24 abajo. Es el mismo número que usa el form de la
 * captura para apoyarse sobre el footer.
 */
export const ALTO_DEL_FOOTER_SIMPLE = 96

/**
 * El footer del mes, que es el más alto: 16 arriba + 48 de las burbujas de
 * categoría + 8 + 38 de la fila "En curso / Categorías" + 8 + 48 de la fila de
 * iconos + 24 abajo.
 */
export const ALTO_DEL_FOOTER_DEL_MES = 190

/** El aire entre la última fila y el borde de arriba del degradado. */
const AIRE = 50

/** Para los listados del mes: el del mes, de meses y el desglose por categoría. */
export const ESPACIO_PARA_EL_FOOTER = ALTO_DEL_FOOTER_DEL_MES + AIRE

/** Para las pantallas de ajuste, donde el footer es solo la fila de iconos. */
export const ESPACIO_PARA_EL_FOOTER_SIMPLE = ALTO_DEL_FOOTER_SIMPLE + AIRE
