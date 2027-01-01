/**
 * Los métodos de pago que crea el usuario: qué código y qué nombre se aceptan.
 *
 * Vive en core por lo mismo que `categorias-propias.js`: la regla vale igual
 * en la API y en la app, que deshabilita el botón de guardar con lo mismo con
 * lo que la API responde 400.
 *
 * **Un método no lleva emoji, al revés que una categoría**: lleva dos
 * caracteres que escribe el usuario y un nombre largo. Los dos caracteres son
 * lo que se ve en la burbuja de la fila, lo que se escribe en la línea de
 * captura y lo que el movimiento guarda, que es lo que deja renombrar un
 * método sin reescribir la historia.
 *
 * `metodos.js` —EF, TC y sus alias— **no desaparece**: describe los
 * movimientos ya registrados, y sus dos códigos son los que se le siembran al
 * perfil la primera vez que prende la capacidad.
 */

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
 * Lleva "DE_METODO" en el nombre y no es `NOMBRE_MAX` a secas como el de las
 * categorías porque `index.js` **esparce** cada submódulo en un solo objeto:
 * dos claves iguales no chocan, gana en silencio la del `require` posterior.
 */
const NOMBRE_DE_METODO_MAX = 24

/** La burbuja es un círculo del alto de una fila: entran dos caracteres. */
const LARGO_DEL_CODIGO = 2

/**
 * Letras y dígitos, sin acentos ni símbolos: el código se escribe en la línea
 * de captura, donde un símbolo chocaría con los delimitadores, y se compara
 * contra lo que los movimientos ya tienen guardado.
 */
const CODIGO_VALIDO = /^[A-Z0-9]{2}$/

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
 * El código va siempre en mayúsculas: es como se ve en todas las filas y como
 * ya estaban escritos EF y TC en los movimientos. Sin esto, "ef" y "EF" serían
 * dos métodos distintos para la misma persona y un movimiento viejo no
 * calzaría con el método que lo explica.
 */
function normalizarCodigoDeMetodo(codigo) {
  return String(codigo ?? '').trim().toUpperCase()
}

/**
 * Valida el código y el nombre de un método propio.
 *
 * Devuelve `{ ok, errores, valor }` con el mismo contrato que el resto de las
 * validaciones del proyecto. `valor` trae los dos ya normalizados, así que
 * quien llama guarda eso y no lo que recibió.
 *
 * **No comprueba que el código ni el nombre estén libres**: eso lo sabe la
 * base, que es la única que ve los métodos del usuario, y lo dice con sus dos
 * únicos.
 */
function validarMetodoPropio(entrada) {
  const errores = []
  const codigo = normalizarCodigoDeMetodo(entrada?.codigo)
  const nombre = normalizarNombreDeMetodo(entrada?.nombre)

  if (!codigo) {
    errores.push('El método necesita dos caracteres para su burbuja.')
  } else if (!CODIGO_VALIDO.test(codigo)) {
    errores.push(`La burbuja lleva ${LARGO_DEL_CODIGO} caracteres, letras o números.`)
  }

  if (!nombre) {
    errores.push('El método necesita un nombre.')
  } else if ([...nombre].length > NOMBRE_DE_METODO_MAX) {
    errores.push(`El nombre no puede pasar de ${NOMBRE_DE_METODO_MAX} caracteres.`)
  } else if (DELIMITADORES.test(nombre)) {
    errores.push('El nombre no puede llevar , | - ni /, porque separan los campos al escribir un movimiento.')
  }

  if (errores.length) return { ok: false, errores, valor: null }

  return { ok: true, errores: [], valor: { codigo, nombre } }
}

module.exports = {
  CODIGO_VALIDO,
  LARGO_DEL_CODIGO,
  NOMBRE_DE_METODO_MAX,
  normalizarCodigoDeMetodo,
  normalizarNombreDeMetodo,
  validarMetodoPropio,
}
