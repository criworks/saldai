const test = require('node:test')
const assert = require('node:assert/strict')

const { CATEGORIAS_HEREDADAS, SIN_CATEGORIA, esCategoriaValida } = require('../categorias')

// Lo que categorizar() hace con las categorías del usuario se prueba en
// categorizar.test.js. Acá se prueba qué vale como categoría y qué quedó del
// catálogo viejo, que es lo que consumen las interfaces para pintar el pasado.

test('solo valen las categorías del usuario, y ninguna', () => {
  assert.ok(esCategoriaValida(SIN_CATEGORIA))
  assert.ok(esCategoriaValida('Gatos', ['Gatos', 'Arriendo']))
  assert.ok(!esCategoriaValida('Gatos', ['Arriendo']))
  // Sin la lista no hay de quién leer las categorías, así que lo único que vale
  // es el comodín. Es el caso de `/movimientos/parsear`, que no pide sesión.
  assert.ok(!esCategoriaValida('Gatos'))
})

test('las del catálogo viejo ya no son válidas', () => {
  // Siguen guardadas en los movimientos de antes y por eso se pueden pintar,
  // pero no se pueden volver a guardar: si valieran, un reclasificar masivo o
  // un PATCH podrían escribir una categoría que el usuario no creó y que no
  // aparece en ninguna lista suya.
  for (const heredada of CATEGORIAS_HEREDADAS) {
    assert.ok(!esCategoriaValida(heredada), `${heredada} no debería valer`)
  }
})

test('el catálogo viejo conserva sus siete nombres', () => {
  // El mapa de color y emoji de @saldai/ui se arma con esta lista, así que si
  // se achica, un movimiento viejo se queda sin icono.
  assert.equal(CATEGORIAS_HEREDADAS.length, 7)
  assert.ok(CATEGORIAS_HEREDADAS.includes('Transporte'))
  assert.ok(!CATEGORIAS_HEREDADAS.includes(SIN_CATEGORIA))
})
