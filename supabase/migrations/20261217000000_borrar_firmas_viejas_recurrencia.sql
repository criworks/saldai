-- Se van las firmas viejas de las tres funciones que escriben un plan
--
-- La migración de la regla de repetición (21-nov) dejó dos versiones de cada
-- una conviviendo a propósito: la vieja, sin los cuatro parámetros de la regla,
-- y la nueva. No era prolijidad de más. Las migraciones las aplica una persona
-- y el deploy de la API sale solo al mergear a `main`, así que los dos momentos
-- no coinciden y cualquiera de los dos órdenes rompe si la firma vieja no está:
-- o la API de producción llama funciones que ya no existen, o la API nueva
-- llama firmas que la base todavía no tiene.
--
-- Ese hueco ya se cerró: el release que lleva la regla salió a `main` el
-- 17-dic-2026 y la migración está aplicada, así que la única API que hay manda
-- siempre los cuatro parámetros (`api/src/recurrencias/columnas.js`) y ninguna
-- llamada puede caer en la firma vieja. Es la misma limpieza que se le hizo a
-- la vista `public.gastos` y a la ruta `/gastos` después del renombre, y por la
-- misma razón: una compatibilidad que se queda de más es una firma que alguien
-- puede volver a llamar sin querer, guardando un plan **sin** regla y
-- respondiendo 200, sin ningún error que mirar.
--
-- El `drop` nombra los tipos de los argumentos porque es lo único que
-- distingue una sobrecarga de la otra: sin la lista, Postgres falla con
-- "function name is not unique" en vez de borrar la que no es. Esa misma lista
-- es la que hace que esta migración no pueda llevarse la firma nueva por
-- delante.

drop function if exists public.editar_recurrencia_desde(
  uuid, date, integer, text, text, text, text, text, text, text, date
);

drop function if exists public.atar_recurrencia_a_movimiento(
  uuid, text, date
);

drop function if exists public.crear_movimiento_con_recurrencia(
  uuid, integer, text, text, text, text, text, date, text, text, date, text, date
);

-- PostgREST cachea el schema: sin esto sigue creyendo que la firma vieja
-- existe, y una llamada con los nombres de argumentos de antes no daría 404
-- sino un error de la base.
notify pgrst, 'reload schema';
