-- public.metodos: los métodos de pago que crea el usuario
--
-- Hasta acá los métodos eran dos, EF y TC, un catálogo fijo en `@saldai/core`
-- igual para todos. Alcanzaba mientras el método era "efectivo o tarjeta", y
-- deja de alcanzar en cuanto la persona tiene dos tarjetas, una cuenta en otro
-- banco o una billetera: el método deja de ser una propiedad del pago y pasa a
-- ser algo que ella nombra.
--
-- La tabla es la gemela de `public.categorias` y por las mismas razones; lo
-- que sigue es lo propio de los métodos.
--
-- ── Por qué no hay FK desde los movimientos ─────────────────────────────────
--
-- `movimientos.metodo` sigue siendo texto y no pasa a ser una FK a esta tabla,
-- igual que la categoría: un movimiento guarda **con qué se pagó**, y eso es
-- información del pasado. Con una FK, renombrar un método reescribiría la
-- historia, y borrarlo dejaría los movimientos sin nada o los borraría en
-- cascada. El costo es que un renombre no arrastra lo ya registrado, que es
-- justo lo que se quiere.
--
-- La columna ya era `text` sin check, así que guardar "Global66" no necesita
-- tocar `movimientos`: lo que cambia es quién decide qué valores existen.

create table if not exists public.metodos (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,

  nombre     text not null check (length(btrim(nombre)) between 1 and 24),
  -- El icono. Qué cuenta como emoji lo decide `@saldai/core/emoji`, que es lo
  -- que la app filtra y la API valida; acá solo se acota el largo, porque un
  -- emoji compuesto son varios code point y el check no puede saber más.
  emoji      text not null check (length(emoji) between 1 and 16),

  creado_en  timestamptz not null default now()
);

comment on table public.metodos is
  'Los métodos de pago declarados por el usuario. EF y TC siguen en @saldai/core solo para los movimientos ya registrados.';

-- Dos métodos con el mismo nombre dejarían a la app sin forma de decir a cuál
-- cae un movimiento, porque el método viaja como texto. Se compara en
-- minúsculas: "efectivo" y "Efectivo" son el mismo para quien lo escribe.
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
-- movimientos guardan su nombre como texto y quedan exactamente como estaban.
create policy "metodos_delete_propios"
  on public.metodos
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
