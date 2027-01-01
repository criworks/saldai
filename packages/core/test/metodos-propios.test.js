const assert = require('node:assert')
const { test } = require('node:test')

const {
  NOMBRE_DE_METODO_MAX,
  normalizarNombreDeMetodo,
  validarMetodoPropio,
} = require('../metodos-propios')

test('acepta un nombre y un emoji, y devuelve el nombre normalizado', () => {
  const r = validarMetodoPropio({ nombre: '  Cuenta   Santander ', emoji: '🏦' })

  assert.equal(r.ok, true)
  // Se guarda lo normalizado y no lo que vino: el único de la base es sobre lo
  // guardado, así que "Efectivo " y "Efectivo" entrarían los dos.
  assert.deepEqual(r.valor, { nombre: 'Cuenta Santander', emoji: '🏦' })
})

test('rechaza un nombre con un delimitador de la línea de captura', () => {
  for (const nombre of ['a,b', 'a|b', 'a-b', 'a/b']) {
    assert.equal(validarMetodoPropio({ nombre, emoji: '💳' }).ok, false, nombre)
  }
})

test('"Tarjeta de crédito" entra en el tope', () => {
  // El tope se eligió para que el nombre no se corte en la fila, y el método
  // más largo de los que ya existían tiene que seguir cabiendo.
  assert.equal(validarMetodoPropio({ nombre: 'Tarjeta de crédito', emoji: '💳' }).ok, true)
})

test('rechaza el nombre vacío y el que pasa el tope', () => {
  assert.equal(validarMetodoPropio({ nombre: '   ', emoji: '💳' }).ok, false)
  assert.equal(
    validarMetodoPropio({ nombre: 'x'.repeat(NOMBRE_DE_METODO_MAX + 1), emoji: '💳' }).ok,
    false,
  )
  assert.equal(
    validarMetodoPropio({ nombre: 'x'.repeat(NOMBRE_DE_METODO_MAX), emoji: '💳' }).ok,
    true,
  )
})

test('el icono tiene que ser un emoji, y uno solo', () => {
  // Las iniciales no sirven de icono: el campo es el mismo que el de una
  // categoría y descarta lo que no es emoji.
  assert.equal(validarMetodoPropio({ nombre: 'Global66', emoji: 'GL' }).ok, false)
  assert.equal(validarMetodoPropio({ nombre: 'Global66', emoji: '' }).ok, false)
  assert.equal(validarMetodoPropio({ nombre: 'Efectivo', emoji: '💵' }).ok, true)
})

test('normalizarNombreDeMetodo no se traga un nombre que es solo espacios', () => {
  assert.equal(normalizarNombreDeMetodo('   '), '')
  assert.equal(normalizarNombreDeMetodo(undefined), '')
})

test('los topes no chocan con los de las categorías en el índice', () => {
  // `index.js` esparce cada submódulo en un solo objeto: dos claves iguales no
  // fallan, gana en silencio la del último `require`.
  const core = require('../index')
  assert.equal(core.NOMBRE_DE_METODO_MAX, NOMBRE_DE_METODO_MAX)
  assert.equal(typeof core.validarMetodoPropio, 'function')
  assert.equal(typeof core.validarCategoriaPropia, 'function')
})
