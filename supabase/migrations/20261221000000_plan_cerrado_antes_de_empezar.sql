-- Un plan se puede cerrar antes de haber propuesto nada.
--
-- "Eliminar la recurrencia" es cortar desde hoy: el plan deja de proponer y lo
-- ya creado no se toca. El corte se escribe en `vigente_hasta` con el día de
-- ayer, pero el check pedía `vigente_hasta >= vigente_desde`, así que un plan
-- anclado hoy —el caso de cualquiera que lo crea y lo elimina el mismo día— no
-- se podía cerrar ahí: se cerraba en su propia fecha de inicio, y un plan con
-- `vigente_hasta = hoy` sigue proponiendo hoy y sigue listándose. Desde la app
-- eso se veía como que eliminar no hacía nada.
--
-- El rango pasa a admitir `vigente_hasta = vigente_desde - 1`, que es el rango
-- vacío: el plan existe, no propone ninguna fecha y nadie lo ve. Un día antes y
-- nada más, porque un `vigente_hasta` muy anterior al ancla no significa nada y
-- sí taparía un error de cálculo.
--
-- De paso arregla un caso latente de `editar_recurrencia_desde`, que cierra el
-- plan anterior con `vigente_hasta = p_desde - 1`: editar "de aquí en adelante"
-- desde el mismo día del ancla violaba el check.

alter table public.recurrencias
  drop constraint recurrencias_vigencia_coherente;

alter table public.recurrencias
  add constraint recurrencias_vigencia_coherente
    check (vigente_hasta is null or vigente_hasta >= vigente_desde - 1);

comment on column public.recurrencias.vigente_hasta is
  'Último día en que propone, inclusive. Null = sin fin. Terminar un plan es escribir acá; un día antes del ancla significa que no propuso nada.';
