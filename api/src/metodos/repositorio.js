const { createSupabaseClient } = require('../supabase')

/**
 * Los métodos de pago que el usuario declaró, atados a su sesión.
 *
 * El cliente se arma con el token del pedido, así que las políticas de la
 * tabla son las que filtran por usuario: ninguna consulta de acá lleva
 * `user_id` en el `where` salvo donde la fila se escribe, que es donde la
 * política lo exige.
 */
function repositorioDeMetodos(token) {
  const supabase = createSupabaseClient(token)

  return {
    /**
     * Los métodos del usuario, en el orden en que los fue creando.
     *
     * Es el único orden que no hay que inventar: alfabético movería de lugar
     * un método al renombrarlo, y por uso pediría contar movimientos en cada
     * lectura de una pantalla que solo lista.
     */
    listar() {
      return supabase
        .from('metodos')
        .select('id, codigo, nombre, creado_en')
        .order('creado_en', { ascending: true })
    },

    crear(userId, { codigo, nombre }) {
      return supabase
        .from('metodos')
        .insert({ user_id: userId, codigo, nombre })
        .select('id, codigo, nombre, creado_en')
        .single()
    },

    /**
     * `maybeSingle()` y no `single()`: un id que no existe, o que es de otro
     * usuario, devuelve cero filas y eso es un 404, no un error de base.
     */
    editar(id, { codigo, nombre }) {
      return supabase
        .from('metodos')
        .update({ codigo, nombre })
        .eq('id', id)
        .select('id, codigo, nombre, creado_en')
        .maybeSingle()
    },

    /**
     * Siembra EF y TC la primera vez que el perfil prende la capacidad.
     *
     * Va por una función de Postgres porque escribe dos tablas —los métodos y
     * la marca de `preferencias`— y a medias deja un perfil al que se le
     * vuelven a sembrar los que ya borró.
     */
    sembrar() {
      return supabase.rpc('sembrar_metodos_iniciales')
    },

    eliminar(id) {
      return supabase
        .from('metodos')
        .delete()
        .eq('id', id)
        .select('id')
        .maybeSingle()
    },
  }
}

module.exports = { repositorioDeMetodos }
