const test = require('node:test')
const assert = require('node:assert/strict')

const { categorizar, SIN_CATEGORIA } = require('../categorias')

// El catálogo fijo con palabras clave se deprecó: `categorizar` ya no adivina
// "uber" → Transporte. Lo único que reconoce son los nombres de las categorías
// que el usuario declaró.

test('sin categorías del usuario no se adivina nada', () => {
  // Es el estado de la app recién instalada, con la capacidad apagada y la
  // lista vacía. Antes el catálogo tapaba ese estado poniéndole al movimiento
  // una categoría que el usuario no eligió y que no podía cambiar de lugar.
  assert.equal(categorizar('taxi'), SIN_CATEGORIA)
  assert.equal(categorizar('spotify'), SIN_CATEGORIA)
  assert.equal(categorizar('almuerzo con el equipo'), SIN_CATEGORIA)
  assert.equal(categorizar('uber eats'), SIN_CATEGORIA)
  // La lista vacía y la ausencia de lista dan lo mismo: `/parsear` no pide
  // sesión, así que nunca tiene de quién leerlas.
  assert.equal(categorizar('taxi', []), SIN_CATEGORIA)
})

test('el nombre del catálogo viejo tampoco se reconoce', () => {
  // Escribir "transporte" en la línea no devuelve la categoría vieja: si lo
  // hiciera, se guardaría una categoría que no está en ninguna lista del
  // usuario y que la API rechaza al corregirla.
  assert.equal(categorizar('transporte'), SIN_CATEGORIA)
  assert.equal(categorizar('45000 uber transporte'), SIN_CATEGORIA)
})

test('una categoría del usuario matchea por su nombre', () => {
  assert.equal(categorizar('innecesario', ['Innecesario']), 'Innecesario')
  // Sin acentos y sin mayúsculas.
  assert.equal(categorizar('MASCOTAS', ['Mascotas']), 'Mascotas')
  assert.equal(categorizar('ninos', ['Niños']), 'Niños')
})

test('el nombre del usuario gana aunque se llame como una del catálogo viejo', () => {
  // Nada hereda: "Transporte" vuelve a existir solo si él la crea, y entonces
  // es suya.
  assert.equal(categorizar('transporte'), SIN_CATEGORIA)
  assert.equal(categorizar('transporte', ['Transporte']), 'Transporte')
})

test('entre dos nombres del usuario gana el más largo', () => {
  // "Transporte" está contenido en "Transporte público": con el corto primero,
  // escribir el largo devolvería el corto y la categoría específica del
  // usuario sería inalcanzable.
  const propias = ['Transporte', 'Transporte público']
  assert.equal(categorizar('transporte publico', propias), 'Transporte público')
  assert.equal(categorizar('transporte', propias), 'Transporte')
})

test('se detecta dentro de una frase, por palabra completa', () => {
  assert.equal(categorizar('arena de la gata', ['Mascotas']), SIN_CATEGORIA)
  assert.equal(categorizar('arena para mascotas', ['Mascotas']), 'Mascotas')
  // Palabra completa: "mascotero" no es "mascotas".
  assert.equal(categorizar('mascotero', ['Mascotas']), SIN_CATEGORIA)
})

test('matchea el plural sin tenerlo listado', () => {
  assert.equal(categorizar('gatos del mes', ['Gato']), 'Gato')
  assert.equal(categorizar('un gato', ['Gato']), 'Gato')
})

test('lo vacío queda sin categoría', () => {
  assert.equal(categorizar('', ['Gato']), SIN_CATEGORIA)
  assert.equal(categorizar('   ', ['Gato']), SIN_CATEGORIA)
})
