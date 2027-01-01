/**
 * @saldai/core — el dominio de Saldai, sin framework y sin red.
 *
 * Lo consumen la API, mobile y web, para que un movimiento signifique lo mismo en
 * las tres. Los submódulos también se pueden importar sueltos:
 * `require('@saldai/core/categorias')`.
 */

module.exports = {
  ...require('./categorias'),
  ...require('./categorias-propias'),
  ...require('./emoji'),
  ...require('./metodos'),
  ...require('./metodos-propios'),
  ...require('./dinero'),
  ...require('./fechas'),
  ...require('./fechas-humanas'),
  ...require('./parser'),
  ...require('./movimientos'),
  ...require('./ediciones'),
  ...require('./recurrencias'),
  ...require('./zonas'),
}
