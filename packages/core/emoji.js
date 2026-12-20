/**
 * Qué cuenta como emoji en el campo del icono de una categoría.
 *
 * Vive en core y no en mobile porque la regla vale en los dos lados: la app
 * filtra lo que se escribe y la API valida lo que recibe, y un emoji que la
 * app acepta y la API rechaza sería un error que solo aparece al guardar.
 *
 * Se comprueba por rangos de code point y no con `\p{Extended_Pictographic}`,
 * que es la forma corta: las clases de propiedad Unicode en expresiones
 * regulares no están en todas las versiones de Hermes, y donde faltan la
 * expresión no falla al evaluarse sino al construirse, o sea al cargar el
 * módulo, que se lleva la pantalla entera. Los rangos funcionan en cualquier
 * motor.
 *
 * Los rangos cubren los bloques de pictogramas, los símbolos y los
 * dingbats. No pretenden ser la lista exacta de emojis de Unicode: el campo no
 * decide qué es un emoji de verdad, solo evita que alguien escriba una palabra
 * donde va un icono.
 */
const RANGOS = [
  [0x1f000, 0x1faff], // Pictogramas: caras, objetos, animales, banderas, símbolos nuevos
  [0x1f1e6, 0x1f1ff], // Indicadores regionales, los que forman las banderas de países
  [0x2600, 0x27bf], // Símbolos misceláneos y dingbats (☕, ✅, ✈)
  [0x2b00, 0x2bff], // Flechas y formas
  [0x3030, 0x303d],
  [0x3297, 0x3299],
  [0xfe0f, 0xfe0f], // Selector de variación: el que vuelve emoji a un símbolo de texto
  [0x200d, 0x200d], // Zero width joiner: el que une ojos y caras en un emoji compuesto
  [0x20e3, 0x20e3], // Keycap, el recuadro de 1️⃣
  [0x1f3fb, 0x1f3ff], // Tonos de piel
]

function esCodePointDeEmoji(punto) {
  return RANGOS.some(([desde, hasta]) => punto >= desde && punto <= hasta)
}

/** `true` si todo lo escrito es emoji y hay al menos un carácter. */
function esSoloEmoji(texto) {
  if (!texto) return false
  for (const caracter of texto) {
    const punto = caracter.codePointAt(0)
    if (punto === undefined || !esCodePointDeEmoji(punto)) return false
  }
  return true
}

/**
 * Deja pasar solo el último emoji de lo que se escribió, y nada si no hay
 * ninguno.
 *
 * Se filtra en vez de rechazar porque el teclado del sistema no se puede
 * limitar a emojis: el usuario puede escribir una letra, y lo que tiene que
 * pasar entonces es que el campo no se mueva, no que aparezca un error.
 *
 * **El último y no el primero**: el campo muestra un icono, pero el teclado de
 * emojis va agregando al final, así que tocar un segundo emoji deja los dos en
 * el texto. Quedándose con el primero, el icono no cambiaba nunca después de la
 * primera elección y el usuario tenía que borrar para corregir. Pegar tres
 * emojis desde el portapapeles deja el tercero por la misma razón: el último
 * que entró es el que la persona eligió.
 *
 * Un emoji compuesto (familia, bandera, tono de piel) es varios code point
 * unidos por ZWJ o por un selector, así que se toma el grupo entero y no su
 * última pieza, que sería otro emoji distinto.
 */
function soloElUltimoEmoji(texto) {
  const grupos = gruposDeEmoji(texto)
  return grupos.length > 0 ? grupos[grupos.length - 1] : ''
}

/**
 * Parte lo escrito en emojis completos, descartando todo lo que no lo sea.
 *
 * Un "grupo" es un emoji tal como lo ve la persona: el code point que lo
 * empieza más los modificadores y las piezas unidas con ZWJ que vengan atrás.
 */
function gruposDeEmoji(texto) {
  const caracteres = [...(texto ?? '')]
  const grupos = []
  let i = 0

  while (i < caracteres.length) {
    const punto = caracteres[i].codePointAt(0)
    // El ZWJ, el selector de variación y el tono de piel no empiezan un emoji:
    // modifican el anterior. Y lo que no es emoji no abre grupo.
    if (punto === undefined || !esCodePointDeEmoji(punto) || esModificador(punto)) {
      i += 1
      continue
    }

    let fin = i + 1
    while (fin < caracteres.length) {
      const siguiente = caracteres[fin].codePointAt(0)
      if (siguiente === undefined) break
      if (esModificador(siguiente)) {
        fin += 1
        continue
      }
      // Después de un ZWJ viene otra pieza del mismo emoji compuesto.
      const anterior = caracteres[fin - 1].codePointAt(0)
      if (anterior === 0x200d && esCodePointDeEmoji(siguiente)) {
        fin += 1
        continue
      }
      break
    }

    grupos.push(caracteres.slice(i, fin).join(''))
    i = fin
  }

  return grupos
}

function esModificador(punto) {
  return punto === 0x200d || punto === 0xfe0f || punto === 0x20e3 || (punto >= 0x1f3fb && punto <= 0x1f3ff)
}

module.exports = { esSoloEmoji, soloElUltimoEmoji }
