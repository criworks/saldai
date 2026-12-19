const { createSupabaseClient } = require('../supabase')

/**
 * Las categorías que el usuario declaró, atadas a su sesión.
 *
 * El cliente se arma con el token del pedido, así que las políticas de la
 * tabla son las que filtran por usuario: ninguna consulta de acá lleva
 * `user_id` en el `where` salvo donde la fila se escribe, que es donde la
 * política lo exige.
 */
function repositorioDeCategorias(token) {
  const supabase = createSupabaseClient(token)

  return {
    /**
     * Las categorías del usuario, en el orden en que las fue creando.
     *
     * Es el único orden que no hay que inventar: alfabético movería de lugar
     * una categoría al renombrarla, y por uso pediría contar movimientos en
     * cada lectura de una pantalla que solo lista.
     */
    listar() {
      return supabase
        .from('categorias')
        .select('id, nombre, emoji, creada_en')
        .order('creada_en', { ascending: true })
    },

    crear(userId, { nombre, emoji }) {
      return supabase
        .from('categorias')
        .insert({ user_id: userId, nombre, emoji })
        .select('id, nombre, emoji, creada_en')
        .single()
    },

    /**
     * `maybeSingle()` y no `single()`: un id que no existe, o que es de otro
     * usuario, devuelve cero filas y eso es un 404, no un error de base.
     */
    editar(id, { nombre, emoji }) {
      return supabase
        .from('categorias')
        .update({ nombre, emoji })
        .eq('id', id)
        .select('id, nombre, emoji, creada_en')
        .maybeSingle()
    },

    eliminar(id) {
      return supabase
        .from('categorias')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle()
    },
  }
}

module.exports = { repositorioDeCategorias }
