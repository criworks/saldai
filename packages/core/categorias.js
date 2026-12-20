/**
 * Las categorías de un movimiento.
 *
 * Son **las que el usuario declaró** (`public.categorias`) y nada más. El
 * catálogo fijo con palabras clave que adivinaba la categoría a partir del item
 * ("uber" → Transporte) **se deprecó**: servía para descubrir el producto con
 * la app recién instalada, pero las categorías son del usuario y ofrecerle
 * siete que él no creó contradice eso. Lo que queda del catálogo es
 * `CATEGORIAS_HEREDADAS`, que no se ofrece ni se valida: solo le pone nombre a
 * lo que quedó guardado en los movimientos de antes.
 *
 * El match es por palabra completa y sin acentos: "gaseosa" no cuenta como
 * "gas" ni "barbería" como "bar", y "cafe" encuentra "café".
 */

const SIN_CATEGORIA = 'Sin categoría'

/**
 * Los nombres del catálogo viejo, **solo para pintar el pasado**.
 *
 * Un movimiento guarda cómo quedó categorizado, que es información del pasado,
 * así que los que se registraron con el catálogo siguen diciendo "Transporte" y
 * tienen que seguir mostrando su color y su emoji. No son opciones: no se
 * listan en ningún selector y `esCategoriaValida` las rechaza, así que no se
 * puede volver a guardar una.
 */
const CATEGORIAS_HEREDADAS = Object.freeze([
  'Delivery',
  'Suscripciones',
  'Mercado',
  'Básicos',
  'Inversión',
  'Ocio',
  'Transporte',
])

/**
 * Qué puede tener el campo categoría de un movimiento que se guarda hoy: una de
 * las del usuario, o ninguna.
 *
 * `categoriasPropias` son los nombres que él declaró. Sin la lista solo vale
 * `SIN_CATEGORIA`, que es lo que vale donde no hay sesión y por lo tanto no hay
 * de quién leer las categorías.
 */
function esCategoriaValida(categoria, categoriasPropias = []) {
  return categoria === SIN_CATEGORIA || (categoriasPropias ?? []).includes(categoria)
}

/** Minúsculas y sin acentos, para que "Café" y "cafe" se comparen igual. */
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * El patrón de un nombre: palabra completa, con el plural opcional.
 *
 * El sufijo opcional "s"/"es" acepta el plural sin tener que listarlo:
 * "auriculares" matchea "auricular", pero "gaseosa" sigue sin matchear "gas".
 */
function patronDe(palabra) {
  return new RegExp(`(^|[^a-z0-9])${escaparRegex(normalizar(palabra))}(?:es|s)?($|[^a-z0-9])`)
}

/**
 * Las categorías del usuario matchean **por su nombre**, que es lo único que se
 * sabe de ellas: el usuario las nombró, no les dio palabras clave.
 *
 * Van de la más larga a la más corta porque una contiene a la otra: con
 * "Transporte" y "Transporte público", escribir el nombre largo matchearía el
 * corto y el usuario vería que su categoría específica "no se reconoce".
 *
 * No se precompilan porque dependen de quién pregunta: el catálogo fijo sí se
 * armaba una sola vez al cargar el módulo, y era lo único que valía la pena
 * cachear.
 */
function patronesPropios(categoriasPropias) {
  return [...(categoriasPropias ?? [])]
    .filter(nombre => typeof nombre === 'string' && nombre.trim())
    .sort((a, b) => b.length - a.length)
    .map(nombre => ({ categoria: nombre, regex: patronDe(nombre) }))
}

/**
 * A qué categoría del usuario cae un texto, o `SIN_CATEGORIA`.
 *
 * **Sin categorías propias no adivina nada**, y eso es lo esperado: la capacidad
 * nace apagada y con la lista vacía, así que hasta que el usuario cree la
 * primera todo cae en "Sin categoría". Antes el catálogo tapaba ese estado
 * poniendo una categoría que el usuario no eligió ni podía cambiar de lugar.
 *
 * @param {string} descripcion
 * @param {string[]} [categoriasPropias] - Los nombres que el usuario declaró.
 * @returns {string} categoría detectada o "Sin categoría"
 */
function categorizar(descripcion, categoriasPropias = []) {
  const texto = normalizar(descripcion || '')
  if (!texto.trim()) return SIN_CATEGORIA

  for (const { categoria, regex } of patronesPropios(categoriasPropias)) {
    if (regex.test(texto)) return categoria
  }

  return SIN_CATEGORIA
}

module.exports = {
  CATEGORIAS_HEREDADAS,
  SIN_CATEGORIA,
  categorizar,
  esCategoriaValida,
}
