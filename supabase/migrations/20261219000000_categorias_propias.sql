-- public.categorias: las categorías que crea el usuario
--
-- Hasta acá las categorías eran un catálogo fijo en `@saldai/core`, igual para
-- todos: siete nombres con sus palabras clave. Eso alcanzaba mientras la app
-- solo clasificaba sola, y deja de alcanzar cuando el usuario puede nombrar las
-- suyas.
--
-- ── El catálogo fijo no se va ───────────────────────────────────────────────
--
-- Sigue siendo lo que el parser usa para **adivinar** la categoría a partir de
-- lo que se escribió ("uber" → Transporte). Esta tabla es otra cosa: lo que el
-- usuario declaró que existe, que es lo que la app lista y pinta. Fusionar las
-- dos en una sola tabla sembrada obligaría a decidir qué pasa con las palabras
-- clave de una categoría que el usuario renombró, y a hacer un backfill cada
-- vez que el catálogo cambia.
--
-- ── Por qué no hay FK desde los movimientos ─────────────────────────────────
--
-- `movimientos.categoria` sigue siendo texto y no pasa a ser una FK a esta
-- tabla. Es a propósito: un movimiento guarda **cómo quedó categorizado**, y
-- esa es información del pasado. Con una FK, renombrar una categoría
-- reescribiría la historia de todos los movimientos viejos, y borrarla los
-- dejaría sin nada o, peor, los borraría en cascada. El costo de la
-- denormalización es que un renombre no arrastra lo ya registrado, que es
-- justo lo que se quiere.

create table if not exists public.categorias (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users (id) on delete cascade,

  nombre     text not null check (length(btrim(nombre)) between 1 and 24),
  -- El icono. Qué cuenta como emoji lo decide `@saldai/core/emoji`, que es lo
  -- que la app filtra y la API valida; acá solo se acota el largo, porque un
  -- emoji compuesto son varios code point y el check no puede saber más.
  emoji      text not null check (length(emoji) between 1 and 16),

  creada_en  timestamptz not null default now()
);

comment on table public.categorias is
  'Las categorías declaradas por el usuario. El catálogo de @saldai/core sigue siendo lo que el parser usa para adivinar.';

-- Dos categorías con el mismo nombre dejarían a la app sin forma de decir a
-- cuál cae un movimiento, porque la categoría viaja como texto. Se compara en
-- minúsculas: "ocio" y "Ocio" son la misma para quien la escribe.
create unique index if not exists categorias_user_nombre_idx
  on public.categorias (user_id, lower(nombre));

-- Se leen siempre por perfil, y en orden de creación: es el orden en que el
-- usuario las fue armando, que es el único que no hay que inventar.
create index if not exists categorias_user_id_creada_idx
  on public.categorias (user_id, creada_en);

alter table public.categorias enable row level security;

drop policy if exists "categorias_select_propias" on public.categorias;
drop policy if exists "categorias_insert_propias" on public.categorias;
drop policy if exists "categorias_update_propias" on public.categorias;
drop policy if exists "categorias_delete_propias" on public.categorias;

create policy "categorias_select_propias"
  on public.categorias
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "categorias_insert_propias"
  on public.categorias
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "categorias_update_propias"
  on public.categorias
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- **Sí hay DELETE acá**, al revés que en `recurrencias` y en `cuentas`. Ahí
-- borrar se llevaba puesta una decisión ya tomada por el usuario; acá no se
-- lleva nada: los movimientos guardan el nombre de la categoría como texto, así
-- que borrarla los deja exactamente como estaban. Lo que desaparece es la
-- categoría de la lista, que es lo que el usuario pidió.
create policy "categorias_delete_propias"
  on public.categorias
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
