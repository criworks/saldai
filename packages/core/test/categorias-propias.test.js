const assert = require('node:assert')
const { test } = require('node:test')

const {
  NOMBRE_MAX,
  normalizarNombreDeCategoria,
  validarCategoriaPropia,
} = require('../categorias-propias')

test('acepta un nombre y un emoji, y devuelve el nombre normalizado', () => {
  const r = validarCategoriaPropia({ nombre: '  Gastos   fijos ', emoji: '🏠' })

  assert.equal(r.ok, true)
  // Se guarda lo normalizado y no lo que vino: el único de la base es sobre lo
  // guardado, así que "Ocio " y "Ocio" entrarían las dos.
  assert.deepEqual(r.valor, { nombre: 'Gastos fijos', emoji: '🏠' })
})

test('rechaza un nombre con un delimitador de la línea de captura', () => {
  // La categoría se escribe dentro de la línea, donde `, | - /` separan
  // campos: uno adentro partiría la línea en otro lugar.
  for (const nombre of ['a,b', 'a|b', 'a-b', 'a/b']) {
    assert.equal(validarCategoriaPropia({ nombre, emoji: '🏠' }).ok, false, nombre)
  }
})

test('rechaza el nombre vacío y el que pasa el tope', () => {
  assert.equal(validarCategoriaPropia({ nombre: '   ', emoji: '🏠' }).ok, false)
  assert.equal(
    validarCategoriaPropia({ nombre: 'x'.repeat(NOMBRE_MAX + 1), emoji: '🏠' }).ok,
    false,
  )
  assert.equal(validarCategoriaPropia({ nombre: 'x'.repeat(NOMBRE_MAX), emoji: '🏠' }).ok, true)
})

test('el tope del nombre se cuenta en caracteres y no en bytes', () => {
  // Con `.length` un nombre de acentos o de emojis daría más largo de lo que
  // se ve en la fila, que es lo que el tope protege.
  assert.equal(validarCategoriaPropia({ nombre: 'á'.repeat(NOMBRE_MAX), emoji: '🏠' }).ok, true)
})

test('el icono tiene que ser un emoji, y uno solo', () => {
  assert.equal(validarCategoriaPropia({ nombre: 'Ocio', emoji: 'ab' }).ok, false)
  assert.equal(validarCategoriaPropia({ nombre: 'Ocio', emoji: '' }).ok, false)
  // Un emoji compuesto son varios code point y tiene que entrar igual.
  assert.equal(validarCategoriaPropia({ nombre: 'Familia', emoji: '👨‍👩‍👧' }).ok, true)
})

test('normalizarNombreDeCategoria no se traga un nombre que es solo espacios', () => {
  assert.equal(normalizarNombreDeCategoria('   '), '')
  assert.equal(normalizarNombreDeCategoria(undefined), '')
})
