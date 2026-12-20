const test = require('node:test')
const assert = require('node:assert/strict')

const { categorizar, CATEGORIAS, SIN_CATEGORIA } = require('../categorias')

test('matchea keywords exactas de cada categoría', () => {
  assert.equal(categorizar('spotify'), 'Suscripciones')
  assert.equal(categorizar('jumbo'), 'Mercado')
  assert.equal(categorizar('arriendo'), 'Básicos')
  assert.equal(categorizar('zapatillas'), 'Inversión')
  assert.equal(categorizar('cerveza'), 'Ocio')
  assert.equal(categorizar('rappi'), 'Delivery')
  assert.equal(categorizar('taxi'), 'Transporte')
})

test('encuentra la keyword dentro de una frase', () => {
  assert.equal(categorizar('almuerzo con el equipo'), 'Ocio')
  assert.equal(categorizar('compra en jumbo del barrio'), 'Mercado')
})

test('ignora mayúsculas y acentos en ambos lados', () => {
  assert.equal(categorizar('CAFÉ'), 'Ocio')
  assert.equal(categorizar('cafe'), 'Ocio')
  assert.equal(categorizar('Inversion'), 'Inversión')
  assert.equal(categorizar('inversión'), 'Inversión')
})

test('matchea el plural sin tenerlo listado', () => {
  assert.equal(categorizar('auriculares sony'), 'Inversión')
  assert.equal(categorizar('alfajores'), 'Ocio')
})

test('no matchea una keyword que es solo parte de otra palabra', () => {
  assert.equal(categorizar('gaseosa'), SIN_CATEGORIA)
  assert.equal(categorizar('barberia'), SIN_CATEGORIA)
  assert.equal(categorizar('barbería'), SIN_CATEGORIA)
})

test('las marcas compuestas tienen su propia keyword', () => {
  assert.equal(categorizar('metrogas'), 'Básicos')
  assert.equal(categorizar('apple tv'), 'Suscripciones')
  assert.equal(categorizar('appletv'), 'Suscripciones')
})

test('el orden de prioridad resuelve las keywords que se solapan', () => {
  assert.equal(categorizar('uber eats'), 'Delivery')
  assert.equal(categorizar('uber'), 'Transporte')
  assert.equal(categorizar('acuenta'), 'Mercado')
  assert.equal(categorizar('cuenta de la luz'), 'Básicos')
})

test('lo que no matchea queda sin categoría', () => {
  assert.equal(categorizar('cosa rara'), SIN_CATEGORIA)
  assert.equal(categorizar(''), SIN_CATEGORIA)
  assert.equal(categorizar('   '), SIN_CATEGORIA)
})

test('toda keyword listada matchea su propia categoría', () => {
  for (const [categoria, keywords] of Object.entries(CATEGORIAS)) {
    for (const keyword of keywords) {
      const resultado = categorizar(keyword)
      assert.notEqual(
        resultado,
        SIN_CATEGORIA,
        `la keyword "${keyword}" de ${categoria} no matchea nada`
      )
    }
  }
})

test('el nombre de cada categoría se categoriza como sí misma', () => {
  // La pantalla de captura manda la categoría confirmada por su nombre. Si un
  // nombre cayera en otra categoría por el orden de prioridad, el movimiento se
  // guardaría con una categoría distinta a la que el usuario tocó.
  for (const categoria of Object.keys(CATEGORIAS)) {
    assert.equal(categorizar(categoria), categoria)
  }
})

// ── Las categorías del usuario ─────────────────────────────────────────────

test('una categoría del usuario matchea por su nombre', () => {
  assert.equal(categorizar('innecesario', ['Innecesario']), 'Innecesario')
  // Sin acentos y sin mayúsculas, igual que el catálogo.
  assert.equal(categorizar('MASCOTAS', ['Mascotas']), 'Mascotas')
  assert.equal(categorizar('ninos', ['Niños']), 'Niños')
})

test('la del usuario gana sobre una palabra clave del catálogo', () => {
  // Él la nombró: si escribe el nombre de su categoría, es esa y no la que el
  // catálogo adivinaría de la misma línea.
  assert.equal(categorizar('cafe'), 'Ocio')
  assert.equal(categorizar('cafe', ['Cafe']), 'Cafe')
})

test('entre dos nombres del usuario gana el más largo', () => {
  // "Transporte" está contenido en "Transporte público": con el corto primero,
  // escribir el largo devolvería el corto y la categoría específica del
  // usuario sería inalcanzable.
  const propias = ['Transporte', 'Transporte público']
  assert.equal(categorizar('transporte publico', propias), 'Transporte público')
  assert.equal(categorizar('transporte', propias), 'Transporte')
})

test('la del usuario también se detecta dentro de una frase, por palabra completa', () => {
  assert.equal(categorizar('arena de la gata', ['Mascotas']), SIN_CATEGORIA)
  assert.equal(categorizar('arena para mascotas', ['Mascotas']), 'Mascotas')
  // Palabra completa: "mascotero" no es "mascotas".
  assert.equal(categorizar('mascotero', ['Mascotas']), SIN_CATEGORIA)
})

test('sin categorías propias se comporta como siempre', () => {
  // El `/parsear` sin sesión no tiene de quién leerlas, así que la lista vacía
  // y la ausencia de lista tienen que dar lo mismo.
  assert.equal(categorizar('taxi', []), 'Transporte')
  assert.equal(categorizar('taxi'), 'Transporte')
})
