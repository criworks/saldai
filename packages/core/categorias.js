/**
 * Categorías de movimiento: el catálogo y la regla que decide a cuál cae un texto.
 *
 * Vive en core porque la API lo necesita para categorizar y las interfaces lo
 * necesitan para listar, pintar y filtrar. Cuando cada una tenía su propia
 * lista, mobile mostraba categorías que la API no conocía.
 *
 * El match es por palabra completa y sin acentos: "gaseosa" no cuenta como
 * "gas" ni "barbería" como "bar", y "cafe" encuentra "café".
 */

const CATEGORIAS = {
  Básicos: [
    'básicos', 'basicos', 'arriendo', 'renta', 'gastos comunes', 'comunidad', 'luz', 'electricidad',
    'agua', 'gas', 'metrogas', 'lipigas', 'abastible', 'cuenta', 'dividendo',
  ],
  Suscripciones: [
    'suscripciones', 'suscripción', 'suscripcion', 'spotify', 'netflix', 'amazon prime', 'hbo', 'disney', 'youtube premium',
    'apple', 'apple tv', 'appletv', 'icloud', 'notion', 'chatgpt', 'openai',
  ],
  Mercado: [
    'mercado', 'supermercado', 'jumbo', 'lider', 'líder', 'santa isabel', 'unimarc', 'tottus', 'acuenta',
    'panaderia', 'panadería', 'verduleria', 'verdulería',
    'feria', 'carniceria', 'carnicería', 'almacen', 'almacén',
  ],
  Inversión: [
    'inversión', 'inversion', 'ahorro', 'ropa', 'zapatillas', 'zapatos', 'audifono', 'audífono',
    'auricular', 'audifonos', 'audífonos', 'earphone', 'headphone',
    'electronico', 'electrónico', 'utensilio', 'cocina', 'impuesto',
    'sii', 'contribuciones', 'seguro', 'herramienta', 'libro', 'curso',
    'tecnologia', 'tecnología', 'computador', 'celular', 'tablet',
  ],
  Ocio: [
    'ocio', 'entretenimiento', 'bar', 'bares', 'cine', 'teatro', 'concierto', 'evento', 'fiesta',
    'alfajor', 'dulce', 'snack', 'helado', 'copa', 'trago', 'cerveza',
    'vino', 'pub', 'discoteca', 'karaoke', 'juego', 'videojuego', 'steam',
    'café', 'cafe', 'cafeteria', 'cafetería', 'almuerzo', 'comida', 'cena',
    'desayuno', 'restaurante', 'restaurant', 'sushi', 'pizza', 'hamburgesa',
    'empanada', 'sandwich', 'lunch',
  ],
  Delivery: [
    'delivery', 'uber eats', 'ubereats', 'rappi', 'pedidosya', 'pedidos ya',
    'domicilio', 'despacho', 'a domicilio',
  ],
  Transporte: [
    'transporte', 'uber', 'cabify', 'bolt', 'indriver', 'taxi', 'metro', 'bip',
    'microbus', 'micro', 'bus', 'combustible', 'bencina',
    'gasolina', 'estacionamiento', 'peaje', 'tren',
  ],
}

// Orden importa: Delivery antes de Transporte para que "uber eats" no caiga en
// Transporte, y Mercado antes de Básicos para que "acuenta" no caiga en "cuenta".
const ORDEN_PRIORIDAD = [
  'Delivery',
  'Suscripciones',
  'Mercado',
  'Básicos',
  'Inversión',
  'Ocio',
  'Transporte',
]

const SIN_CATEGORIA = 'Sin categoría'

/** Las categorías reales, sin el comodín. Para selectores y filtros. */
const NOMBRES_CATEGORIAS = Object.freeze([...ORDEN_PRIORIDAD])

/** Todo lo que un movimiento puede tener en el campo categoría. */
const TODAS_LAS_CATEGORIAS = Object.freeze([...ORDEN_PRIORIDAD, SIN_CATEGORIA])

/**
 * `categoriasPropias` son los nombres que el usuario declaró. Sin la lista solo
 * valen las del catálogo, que es lo que vale donde no hay sesión.
 */
function esCategoriaValida(categoria, categoriasPropias = []) {
  return TODAS_LAS_CATEGORIAS.includes(categoria) || (categoriasPropias ?? []).includes(categoria)
}

/** Minúsculas y sin acentos, para que "Café" y "cafe" se comparen igual. */
function normalizar(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
}

function escaparRegex(texto) {
  return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Las keywords se precompilan una vez: el servidor categoriza en cada movimiento y
 * armar los regex en caliente sería trabajo repetido.
 *
 * El sufijo opcional "s"/"es" acepta el plural sin tener que listarlo:
 * "auriculares" matchea "auricular", pero "gaseosa" sigue sin matchear "gas".
 */
const PATRONES = ORDEN_PRIORIDAD.map(categoria => ({
  categoria,
  regex: CATEGORIAS[categoria].map(kw => patronDe(kw)),
}))

/** El patrón de una palabra: palabra completa, con el plural opcional. */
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
 * No se precompilan como las del catálogo porque dependen de quién pregunta, y
 * son pocas: las del catálogo son fijas y se arman una sola vez al cargar el
 * módulo, que es lo que vale la pena cachear.
 */
function patronesPropios(categoriasPropias) {
  return [...(categoriasPropias ?? [])]
    .filter(nombre => typeof nombre === 'string' && nombre.trim())
    .sort((a, b) => b.length - a.length)
    .map(nombre => ({ categoria: nombre, regex: patronDe(nombre) }))
}

/**
 * @param {string} descripcion
 * @param {string[]} [categoriasPropias] - Los nombres de las categorías que el
 *   usuario declaró. Van primero: él las nombró, así que su nombre gana sobre
 *   una palabra clave del catálogo que caiga en la misma línea. Sin esta lista
 *   la función hace lo de siempre, que es lo que necesitan el `/parsear` sin
 *   sesión y los tests del catálogo.
 * @returns {string} categoría detectada o "Sin categoría"
 */
function categorizar(descripcion, categoriasPropias = []) {
  const texto = normalizar(descripcion || '')
  if (!texto.trim()) return SIN_CATEGORIA

  for (const { categoria, regex } of patronesPropios(categoriasPropias)) {
    if (regex.test(texto)) return categoria
  }

  for (const { categoria, regex } of PATRONES) {
    if (regex.some(re => re.test(texto))) return categoria
  }

  return SIN_CATEGORIA
}

module.exports = {
  CATEGORIAS,
  NOMBRES_CATEGORIAS,
  TODAS_LAS_CATEGORIAS,
  SIN_CATEGORIA,
  categorizar,
  esCategoriaValida,
}
