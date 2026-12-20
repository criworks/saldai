/**
 * Las categorías que crea el usuario: qué nombre y qué icono se aceptan.
 *
 * Vive en core porque la regla vale igual en la API y en la app: la app
 * deshabilita el botón de guardar con lo mismo con lo que la API responde 400,
 * así que lo que se ve y lo que se guarda no pueden discrepar.
 *
 * El catálogo fijo de `categorias.js` **no desaparece**: sigue siendo lo que
 * el parser usa para adivinar una categoría a partir del item escrito. Estas
 * son las del usuario, que son las que la app lista y muestra.
 */

const { esSoloEmoji } = require('./emoji')

/**
 * Un nombre de categoría se escribe dentro de la línea de captura, donde
 * `, | - /` separan campos: uno con un delimitador adentro partiría la línea
 * en otro lugar y el movimiento quedaría con el item cortado.
 */
const DELIMITADORES = /[,|/-]/

/**
 * El tope es el del ancho de la fila, no el de la columna: un nombre más largo
 * se corta con puntos suspensivos en la lista y entonces dos categorías
 * distintas se ven iguales.
 */
const NOMBRE_MAX = 24

/** Un emoji compuesto (familia, bandera, tono de piel) son varios code point. */
const EMOJI_MAX = 16

/**
 * Normaliza el nombre tal como se va a guardar: sin espacios al borde y sin
 * espacios repetidos adentro.
 *
 * Se normaliza antes de comparar y no después porque el único de la base es
 * sobre el nombre guardado: "Ocio " y "Ocio" entrarían las dos si cada una se
 * guardara como vino.
 */
function normalizarNombreDeCategoria(nombre) {
  return String(nombre ?? '').trim().replace(/\s+/g, ' ')
}

/**
 * Valida el nombre y el icono de una categoría propia.
 *
 * Devuelve `{ ok, errores, valor }` con el mismo contrato que el resto de las
 * validaciones del proyecto. `valor` trae el nombre ya normalizado, así que
 * quien llama guarda eso y no lo que recibió.
 *
 * **No comprueba que el nombre esté libre**: eso lo sabe la base, que es la
 * única que ve las categorías del usuario, y lo dice con su único.
 */
function validarCategoriaPropia(entrada) {
  const errores = []
  const nombre = normalizarNombreDeCategoria(entrada?.nombre)
  const emoji = String(entrada?.emoji ?? '')

  if (!nombre) {
    errores.push('La categoría necesita un nombre.')
  } else if ([...nombre].length > NOMBRE_MAX) {
    errores.push(`El nombre no puede pasar de ${NOMBRE_MAX} caracteres.`)
  } else if (DELIMITADORES.test(nombre)) {
    errores.push('El nombre no puede llevar , | - ni /, porque separan los campos al escribir un movimiento.')
  }

  if (!emoji) {
    errores.push('La categoría necesita un icono.')
  } else if (!esSoloEmoji(emoji)) {
    errores.push('El icono tiene que ser un emoji.')
  } else if ([...emoji].length > EMOJI_MAX) {
    errores.push('El icono tiene que ser un solo emoji.')
  }

  if (errores.length) return { ok: false, errores, valor: null }

  return { ok: true, errores: [], valor: { nombre, emoji } }
}

module.exports = {
  EMOJI_MAX,
  NOMBRE_MAX,
  normalizarNombreDeCategoria,
  validarCategoriaPropia,
}
