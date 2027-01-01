const assert = require('node:assert')
const { test } = require('node:test')

const {
  NOMBRE_DE_METODO_MAX,
  normalizarCodigoDeMetodo,
  normalizarNombreDeMetodo,
  validarMetodoPropio,
} = require('../metodos-propios')

test('acepta código y nombre, y devuelve los dos normalizados', () => {
  const r = validarMetodoPropio({ codigo: ' g6 ', nombre: '  Cuenta   Global ' })

  assert.equal(r.ok, true)
  // El código va en mayúsculas y el nombre sin espacios de más: los únicos de
  // la base son sobre lo guardado, así que "ef" y "EF" entrarían los dos.
  assert.deepEqual(r.valor, { codigo: 'G6', nombre: 'Cuenta Global' })
})

test('el código es de dos caracteres, letras o números', () => {
  assert.equal(validarMetodoPropio({ codigo: 'E', nombre: 'Efectivo' }).ok, false)
  assert.equal(validarMetodoPropio({ codigo: 'EFE', nombre: 'Efectivo' }).ok, false)
  assert.equal(validarMetodoPropio({ codigo: '', nombre: 'Efectivo' }).ok, false)
  // Un símbolo chocaría con los delimitadores de la línea de captura.
  assert.equal(validarMetodoPropio({ codigo: 'E-', nombre: 'Efectivo' }).ok, false)
  assert.equal(validarMetodoPropio({ codigo: 'EF', nombre: 'Efectivo' }).ok, true)
  assert.equal(validarMetodoPropio({ codigo: 'G6', nombre: 'Global66' }).ok, true)
})

test('un método no lleva emoji, al revés que una categoría', () => {
  // Es lo que distingue a los dos formularios: acá la burbuja son dos
  // caracteres que escribe el usuario.
  const r = validarMetodoPropio({ codigo: 'EF', nombre: 'Efectivo', emoji: '💵' })

  assert.equal(r.ok, true)
  assert.deepEqual(Object.keys(r.valor).sort(), ['codigo', 'nombre'])
})

test('rechaza un nombre con un delimitador de la línea de captura', () => {
  for (const nombre of ['a,b', 'a|b', 'a-b', 'a/b']) {
    assert.equal(validarMetodoPropio({ codigo: 'XX', nombre }).ok, false, nombre)
  }
})

test('"Tarjeta de crédito" entra en el tope', () => {
  // El tope se eligió para que el nombre no se corte en la fila, y el método
  // más largo de los que ya existían tiene que seguir cabiendo.
  assert.equal(validarMetodoPropio({ codigo: 'TC', nombre: 'Tarjeta de crédito' }).ok, true)
})

test('rechaza el nombre vacío y el que pasa el tope', () => {
  assert.equal(validarMetodoPropio({ codigo: 'EF', nombre: '   ' }).ok, false)
  assert.equal(
    validarMetodoPropio({ codigo: 'EF', nombre: 'x'.repeat(NOMBRE_DE_METODO_MAX + 1) }).ok,
    false,
  )
  assert.equal(
    validarMetodoPropio({ codigo: 'EF', nombre: 'x'.repeat(NOMBRE_DE_METODO_MAX) }).ok,
    true,
  )
})

test('el tope del nombre se cuenta en caracteres y no en bytes', () => {
  assert.equal(
    validarMetodoPropio({ codigo: 'EF', nombre: 'á'.repeat(NOMBRE_DE_METODO_MAX) }).ok,
    true,
  )
})

test('los normalizadores no se tragan lo que es solo espacios', () => {
  assert.equal(normalizarNombreDeMetodo('   '), '')
  assert.equal(normalizarNombreDeMetodo(undefined), '')
  assert.equal(normalizarCodigoDeMetodo('  '), '')
  assert.equal(normalizarCodigoDeMetodo(undefined), '')
})

test('los topes no chocan con los de las categorías en el índice', () => {
  // `index.js` esparce cada submódulo en un solo objeto: dos claves iguales no
  // fallan, gana en silencio la del último `require`.
  const core = require('../index')
  assert.equal(core.NOMBRE_DE_METODO_MAX, NOMBRE_DE_METODO_MAX)
  assert.equal(typeof core.validarMetodoPropio, 'function')
  assert.equal(typeof core.validarCategoriaPropia, 'function')
})
