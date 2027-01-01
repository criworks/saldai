-- public.metodos: los métodos de pago que crea el usuario
--
-- Hasta acá los métodos eran dos, EF y TC, un catálogo fijo en `@saldai/core`
-- igual para todos. Alcanzaba mientras el método era "efectivo o tarjeta", y
-- deja de alcanzar en cuanto la persona tiene dos tarjetas, una cuenta en otro
-- banco o una billetera: el método deja de ser una propiedad del pago y pasa a
-- ser algo que ella nombra.
--
-- ── Código y nombre, y no emoji ─────────────────────────────────────────────
--
-- Un método es **dos caracteres que escribe el usuario** más el nombre largo,
-- y no lleva emoji como una categoría. Los dos caracteres son lo que se ve en
-- la burbuja de la fila, lo que se escribe en la línea de captura
-- (`45000, uber, transporte, ayer, ef`) y **lo que el movimiento guarda**.
--
-- Que el movimiento guarde el código y no el nombre es lo que deja renombrar
-- un método sin reescribir la historia, y lo que hace que los movimientos ya
-- registrados —con EF y TC— sigan calzando con los dos métodos que se
-- siembran más abajo.
--
-- ── Por qué no hay FK desde los movimientos ─────────────────────────────────
--
-- `movimientos.metodo` sigue siendo texto y no pasa a ser una FK a esta tabla,
-- igual que la categoría: un movimiento guarda **con qué se pagó**, y eso es
-- información del pasado. Con una FK, borrar un método dejaría los
-- movimientos sin nada o los borraría en cascada. El costo es que borrar un
-- método no arrastra lo ya registrado, que es justo lo que se quiere.
--
-- La columna ya era `text` sin check, así que guardar "G6" no necesita tocar
-- `movimientos`: lo que cambia es quién decide qué valores existen.

create table if not exists public.metodos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,

  -- Los dos caracteres de la burbuja. Mayúsculas porque es como se ven en
  -- todas las filas y como ya estaban escritos EF y TC en los movimientos: sin
  -- normalizar, "ef" y "EF" serían dos métodos distintos para la misma
  -- persona.
  codigo     text not null check (codigo ~ '^[A-Z0-9]{2}$'),
  nombre     text not null check (length(btrim(nombre)) between 1 and 24),

  creado_en  timestamptz not null default now()
);

comment on table public.metodos is
  'Los métodos de pago declarados por el usuario: dos caracteres y un nombre largo. El movimiento guarda el código.';
comment on column public.metodos.codigo is
  'Los dos caracteres de la burbuja, y lo que guarda movimientos.metodo. En mayúsculas.';

-- Dos métodos con el mismo código serían indistinguibles para un movimiento,
-- que guarda el código y nada más.
create unique index if not exists metodos_user_codigo_idx
  on public.metodos (user_id, codigo);

-- Y dos con el mismo nombre serían indistinguibles para quien los lee. Se
-- compara en minúsculas: "efectivo" y "Efectivo" son el mismo para quien lo
-- escribe.
create unique index if not exists metodos_user_nombre_idx
  on public.metodos (user_id, lower(nombre));

-- Se leen siempre por perfil, y en orden de creación: es el orden en que el
-- usuario los fue armando, que es el único que no hay que inventar.
create index if not exists metodos_user_id_creado_idx
  on public.metodos (user_id, creado_en);

alter table public.metodos enable row level security;

drop policy if exists "metodos_select_propios" on public.metodos;
drop policy if exists "metodos_insert_propios" on public.metodos;
drop policy if exists "metodos_update_propios" on public.metodos;
drop policy if exists "metodos_delete_propios" on public.metodos;

create policy "metodos_select_propios"
  on public.metodos
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "metodos_insert_propios"
  on public.metodos
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "metodos_update_propios"
  on public.metodos
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- Hay DELETE, igual que en `categorias` y al revés que en `recurrencias`:
-- borrar un método no se lleva puesta ninguna decisión del usuario, porque los
-- movimientos guardan su código como texto y quedan exactamente como estaban.
create policy "metodos_delete_propios"
  on public.metodos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- ── Los dos métodos de siempre, ahora del usuario ───────────────────────────
--
-- EF y TC dejan de ser un catálogo fijo y pasan a ser dos métodos suyos, que
-- puede renombrar o borrar. Nacen con sus códigos de siempre, así que los
-- movimientos ya registrados siguen calzando sin reescribir ninguno.
--
-- Se siembran **una sola vez**, al prender la capacidad, y por eso hace falta
-- la marca: sin ella, alguien que borra los dos y apaga y prende el switch se
-- los encuentra de vuelta. La marca vive en `preferencias`, que es la fila que
-- ya describe lo que el perfil decidió sobre esta función.
alter table public.preferencias
  add column if not exists metodos_sembrados boolean not null default false;

comment on column public.preferencias.metodos_sembrados is
  'Si a este perfil ya se le crearon EF y TC como métodos propios. Evita resembrarlos al prender el switch de nuevo.';

-- Escribe dos tablas —`metodos` y la marca de `preferencias`—, y a medias deja
-- un perfil al que se le vuelven a sembrar los métodos que ya borró. Por eso
-- es una función y no dos llamadas desde la API, igual que confirmar una
-- ocurrencia recurrente.
-- `security invoker` (el default, escrito igual para que se lea) y
-- `search_path = ''`, como las funciones de recurrencias: la RLS de las dos
-- tablas sigue valiendo, así que la función no puede sembrarle métodos a otro
-- perfil, y el search_path vacío obliga a nombres calificados para que nadie
-- pueda colgar una tabla suya delante de `public`.
create or replace function public.sembrar_metodos_iniciales()
returns setof public.metodos
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_user uuid := (select auth.uid());
  v_sembrados boolean;
begin
  if v_user is null then
    raise exception 'Se necesita una sesión para sembrar los métodos.';
  end if;

  select metodos_sembrados into v_sembrados
  from public.preferencias
  where user_id = v_user
  for update;

  -- Sin fila de preferencias todavía no se sembró nunca: la fila nace en el
  -- primer guardado, y prender el switch es justamente uno.
  if not coalesce(v_sembrados, false) then
    insert into public.metodos (user_id, codigo, nombre)
    values
      (v_user, 'EF', 'Efectivo'),
      (v_user, 'TC', 'Tarjeta de crédito')
    -- Si el perfil ya tiene un método con ese código o ese nombre, el suyo
    -- gana: sembrar no puede pisar lo que la persona escribió.
    on conflict do nothing;

    insert into public.preferencias (user_id, metodos_sembrados)
    values (v_user, true)
    on conflict (user_id) do update
      set metodos_sembrados = true, actualizado_en = now();
  end if;

  return query
    select * from public.metodos where user_id = v_user order by creado_en;
end;
$$;

comment on function public.sembrar_metodos_iniciales is
  'Crea EF y TC como métodos del perfil la primera vez que se prende la capacidad. Idempotente por la marca de preferencias.';
