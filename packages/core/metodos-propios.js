/**
 * Los métodos de pago que crea el usuario: qué nombre y qué icono se aceptan.
 *
 * Vive en core por lo mismo que `categorias-propias.js`: la regla vale igual
 * en la API y en la app, que deshabilita el botón de guardar con lo mismo con
 * lo que la API responde 400.
 *
 * `metodos.js` —EF, TC y sus alias— **no desaparece**: es lo que describe los
 * movimientos ya registrados, que guardaron el código como texto. Lo que el
 * usuario declara son estos.
 */

const { esSoloEmoji } = require('./emoji')

/**
 * Un nombre de método se escribe dentro de la línea de captura, donde
 * `, | - /` separan campos: uno con un delimitador adentro partiría la línea
 * en otro lugar y el movimiento quedaría con el item cortado.
 */
const DELIMITADORES = /[,|/-]/

/**
 * El mismo tope que el de una categoría, y por la misma razón: es el del ancho
 * de la fila. Un nombre más largo se corta con puntos suspensivos y entonces
 * dos métodos distintos se ven iguales. Entra "Tarjeta de crédito".
 *
 * Los dos topes llevan "DE_METODO" en el nombre y no son `NOMBRE_MAX` a secas
 * como los de las categorías porque `index.js` **esparce** cada submódulo en
 * un solo objeto: dos claves iguales no chocan, gana en silencio la del
 * submódulo que se requiere después.
 */
const NOMBRE_DE_METODO_MAX = 24

/** Un emoji compuesto (familia, bandera, tono de piel) son varios code point. */
const EMOJI_DE_METODO_MAX = 16

/**
 * Normaliza el nombre tal como se va a guardar: sin espacios al borde y sin
 * espacios repetidos adentro.
 *
 * Se normaliza antes de comparar y no después porque el único de la base es
 * sobre el nombre guardado: "Efectivo " y "Efectivo" entrarían los dos si cada
 * uno se guardara como vino.
 */
function normalizarNombreDeMetodo(nombre) {
  return String(nombre ?? '').trim().replace(/\s+/g, ' ')
}

/**
 * Valida el nombre y el icono de un método propio.
 *
 * Devuelve `{ ok, errores, valor }` con el mismo contrato que el resto de las
 * validaciones del proyecto. `valor` trae el nombre ya normalizado, así que
 * quien llama guarda eso y no lo que recibió.
 *
 * **No comprueba que el nombre esté libre**: eso lo sabe la base, que es la
 * única que ve los métodos del usuario, y lo dice con su único.
 */
function validarMetodoPropio(entrada) {
  const errores = []
  const nombre = normalizarNombreDeMetodo(entrada?.nombre)
  const emoji = String(entrada?.emoji ?? '')

  if (!nombre) {
    errores.push('El método necesita un nombre.')
  } else if ([...nombre].length > NOMBRE_DE_METODO_MAX) {
    errores.push(`El nombre no puede pasar de ${NOMBRE_DE_METODO_MAX} caracteres.`)
  } else if (DELIMITADORES.test(nombre)) {
    errores.push('El nombre no puede llevar , | - ni /, porque separan los campos al escribir un movimiento.')
  }

  if (!emoji) {
    errores.push('El método necesita un icono.')
  } else if (!esSoloEmoji(emoji)) {
    errores.push('El icono tiene que ser un emoji.')
  } else if ([...emoji].length > EMOJI_DE_METODO_MAX) {
    errores.push('El icono tiene que ser un solo emoji.')
  }

  if (errores.length) return { ok: false, errores, valor: null }

  return { ok: true, errores: [], valor: { nombre, emoji } }
}

module.exports = {
  EMOJI_DE_METODO_MAX,
  NOMBRE_DE_METODO_MAX,
  normalizarNombreDeMetodo,
  validarMetodoPropio,
}
