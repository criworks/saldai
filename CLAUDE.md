# CLAUDE.md — Saldai (monorepo)

Qué hay en este repo y cómo se trabaja. Describe lo que se verifica leyendo el
código: si algo de acá no coincide con el código, el archivo está mal y
corregirlo es parte del cambio.

`mobile/CLAUDE.md` tiene lo propio de la app; esto es lo transversal.

---

## Qué es

Registrar un movimiento escribiéndolo en lenguaje casi natural, en una línea:

```
monto, item, categoría, fecha, método
45000, uber, transporte, ayer, ef
```

Delimitadores: `, | - /`. Categoría y fecha son opcionales. Método por defecto
TC. El parser que lo entiende es `packages/core/parser.js`.

---

## Workspaces

npm workspaces, Node 22 (`.node-version`, y `engines` en la raíz y en `api/`).
Un solo lockfile, el de la raíz: `*/package-lock.json` está en `.gitignore` a
propósito, porque `npm ci` de CI y de los deploys sale del de arriba.

| Workspace | Qué es | Dónde corre |
|-----------|--------|-------------|
| `packages/core` (`@saldai/core`) | El dominio: categorías, métodos, montos, fechas y el parser | En todos |
| `packages/ui` (`@saldai/ui`) | Tokens de diseño; le pone color y emoji a las categorías del core | En todos |
| `api` | Express + Supabase (Postgres) | Render |
| `mobile` | Expo / React Native | EAS / el teléfono |
| `web` | Next.js | Vercel |

### `packages/core`

Sin framework, sin red y **sin `process.env`**: por eso puede correr dentro del
bundle de mobile. Lo que depende del entorno entra como argumento — la zona
horaria se le pasa, no la lee: la API la resuelve en `api/src/config.js` y
mobile la lee del dispositivo en `mobile/lib/zona.ts`.

`registrarMovimiento()` (`movimientos.js`) es el **único punto de entrada de
escritura**: resuelve el "hoy" una sola vez y devuelve, junto al resultado del
parser, el contexto que usó (`zona` y `hoyResuelto`). Eso es lo que se guarda en
la fila para que la fecha se pueda volver a derivar desde `input_original`; sin
el contexto, re-correr el parser cambia la fecha de todo lo que se escribió como
"hoy" o "ayer". CommonJS, con submódulos importables suelto
(`require('@saldai/core/parser')`) y los tipos del contrato de la API en
`index.d.ts`. Tests con `node --test`.

**Las categorías son las del usuario, y nada más.** `public.categorias` son las
que él declaró; sus reglas de nombre e icono están en `categorias-propias.js`,
porque la app deshabilita el guardado con lo mismo con lo que la API responde
400. **`movimientos.categoria` sigue siendo texto y no es una FK**: un
movimiento guarda cómo quedó categorizado, que es información del pasado, así
que un renombre no reescribe la historia y un borrado no se lleva nada puesto.

**El catálogo fijo con palabras clave se deprecó** (20-dic-2026). Hasta entonces
`categorias.js` adivinaba la categoría a partir del item ("uber" → Transporte),
y servía para que la app recién instalada mostrara algo. Se fue porque las
categorías son del usuario: ofrecerle siete que él no creó contradice eso, y
ninguna de las dos mitades se podía fusionar con la otra sin decidir qué pasa
con las palabras clave de una categoría renombrada y sin un backfill cada vez
que el catálogo cambiara. Lo que quedó es `CATEGORIAS_HEREDADAS`, los siete
nombres **y nada más que para pintar el pasado**: los movimientos registrados
antes siguen diciendo "Transporte" y `packages/ui` les sigue dando su color y su
emoji. No son opciones y **`esCategoriaValida` las rechaza**, así que no se
puede volver a guardar una.

**El parser reconoce los nombres del usuario.**
`categorizar(texto, categoriasPropias)` los matchea **por su nombre**, que es lo
único que se sabe de ellas: él las nombró, no les dio palabras clave. Entre dos
gana el de nombre más largo, o "Transporte público" sería inalcanzable teniendo
"Transporte". **Sin esa lista no adivina nada**, y eso es lo esperado: la
capacidad nace apagada y la lista vacía, así que hasta la primera categoría todo
cae en "Sin categoría". Por eso `POST /movimientos`, `PATCH /movimientos/:id`,
`POST /recurrencias` y `PATCH /recurrencias/:id` cargan las categorías antes de
parsear o de validar; si esa lectura falla, el alta **sigue** sin categoría,
porque perder el movimiento entero por una lista auxiliar es peor.
`POST /movimientos/parsear` no las carga: no pide sesión, así que todo lo que
parsea queda en "Sin categoría" aunque la línea traiga una categoría escrita.

**Los métodos de pago también son del usuario** (1-ene-2027). `public.metodos`
son los que él declaró, y sus reglas están en `metodos-propios.js`. Un método
**no es una categoría con otro nombre**: lleva **dos caracteres que escribe la
persona** y un nombre largo, y no lleva emoji. Los dos caracteres son lo que se
ve en la burbuja, lo que se escribe en la línea de captura y **lo que
`movimientos.metodo` guarda**, que es lo que deja renombrar un método sin
reescribir la historia.

`metodos.js` —EF, TC y sus alias— sigue existiendo, y ahí está la diferencia
con lo que pasó con las categorías: **EF y TC no quedaron solo para pintar el
pasado, se le siembran al perfil como métodos suyos** la primera vez que
prende la capacidad, con sus códigos de siempre. Por eso los movimientos ya
registrados siguen calzando sin backfill. La siembra es
`sembrar_metodos_iniciales()` y es idempotente por `preferencias.metodos_sembrados`:
sin esa marca, alguien que borra los dos y apaga y prende el switch se los
encuentra de vuelta.

Los topes de `metodos-propios.js` se llaman `NOMBRE_DE_METODO_MAX` y no
`NOMBRE_MAX` como los de las categorías porque **`index.js` esparce cada
submódulo en un solo objeto**: dos claves iguales no fallan, gana en silencio
la del `require` posterior.

`ediciones.js` hace lo propio para la edición a mano de un movimiento: qué
campos se pueden corregir, sus topes, y qué queda marcado como editado.

Si una regla significa lo mismo en la API y en la app, va acá y no duplicada en
las dos.

### `packages/ui`

`tokens.js` es la fuente de verdad de colores, tipografía, spacing, radios y
medidas, más una capa `semantic` con los nombres que usa la UI (`card`,
`muted-foreground`, `border-active`).

De ahí salen, generados, dos archivos que **nunca se editan a mano**:

- `mobile/global.css` → `npm run tokens:css` (lo verifica `tokens:css:check`)
- las clases de `mobile/tailwind.config.js`, que lee los tokens directo

Acá vive el color y el emoji de los nombres del catálogo viejo
(`CATEGORIAS_HEREDADAS` de `@saldai/core`), que es lo único que todavía los
necesita: los movimientos de antes. Las categorías del usuario traen su propio
emoji, y quien las dibuja lo resuelve con `emojiDeCategoria`, en
`mobile/features/categorias/`: sin eso, una categoría suya caía al comodín 💸.

### `api`

`server.js` solo carga la config y abre el puerto; la app se arma en
`src/app.js`, que es lo que permite montarla en un test con supertest sin
levantar un proceso. Rutas en `src/rutas/`, consultas a Supabase en
`src/movimientos/repositorio.js` y `src/perfil/repositorio.js`, validación de
parámetros como funciones puras en `src/movimientos/validacion.js`.

Endpoints:

| Ruta | Sesión |
|------|--------|
| `GET /categorias` | sí |
| `POST /categorias` | sí |
| `PATCH /categorias/:id` | sí |
| `DELETE /categorias/:id` | sí |
| `GET /metodos` | sí |
| `POST /metodos` | sí |
| `POST /metodos/sembrar` | sí |
| `PATCH /metodos/:id` | sí |
| `DELETE /metodos/:id` | sí |
| `POST /movimientos/parsear` | no |
| `POST /movimientos` | sí |
| `PATCH /movimientos/:id` | sí |
| `DELETE /movimientos/:id` | sí |
| `GET /movimientos?mes=&anio=` | sí |
| `GET /movimientos/anuales?anio=` | sí |
| `DELETE /perfil` | sí |
| `GET /recurrencias` | sí |
| `POST /recurrencias` | sí |
| `PATCH /recurrencias/:id` | sí |
| `GET /recurrencias/propuestas` | sí |
| `POST /recurrencias/propuestas/confirmar` | sí |
| `POST /recurrencias/propuestas/omitir` | sí |
| `DELETE /recurrencias/propuestas/omitida` | sí |
| `GET /perfil/preferencias` | sí |
| `PATCH /perfil/preferencias` | sí |
| `GET /health` | no (keep-alive de Render) |
| `GET /health/db` | no |

**`/gastos` ya no existe, y no vuelve.** El renombre a `movimiento` dejó el
nombre viejo montado como alias, y la base dejó una vista `public.gastos`, las
dos por la misma razón: una app ya instalada en un teléfono no se actualiza con
el deploy de la API. Las dos se sacaron el 13-nov-2026, una vez que ningún build
instalado le hablaba. Queda un test en `api/test/app.test.js` que comprueba que
`/gastos` responde 404, para que el nombre no vuelva de casualidad en un montaje
copiado de otra ruta. **`web/` todavía le habla a `/gastos`**, y por eso da 404:
está en pausa y hoy tampoco tiene auth, así que cuando se retome hay que
apuntarla a `/movimientos`.

`DELETE /perfil` borra los movimientos del usuario y su cuenta, llamando a
`delete_user()`. **Es el único camino**: mobile no le habla a Supabase
directamente para escribir.

**Recurrencia con confirmación.** Un plan (`public.recurrencias`) propone;
confirmar es lo que **crea** el movimiento. Las propuestas **no se guardan**:
una pendiente es la ausencia de una fila en `public.ocurrencias_recurrentes`,
que es donde van las decisiones ya tomadas (`confirmada` u `omitida`). Las
fechas se derivan del plan en `packages/core/recurrencias.js`, y por eso no hay
ningún proceso que corra solo. `GET /recurrencias/propuestas` acepta `hasta`
(ISO) para decir hasta dónde proponer, porque la app las muestra en el día que
les toca dentro del mes que se está mirando; **solo estira la ventana hacia
adelante**, con un tope de 400 días: un valor anterior a hoy se ignora, porque
lo atrasado se debe igual y es lo que el usuario se está olvidando. Confirmar y editar-de-aquí-en-adelante pasan por
dos funciones de Postgres (`confirmar_ocurrencia_recurrente`,
`editar_recurrencia_desde`) porque cada una escribe dos tablas y a medias
dejan, respectivamente, un movimiento duplicable y un perfil sin recurrencia.
`recurrencias` no tiene política de DELETE: terminar un plan es escribir
`vigente_hasta`, y el día lo calcula `corteAlTerminar` en core: ayer, o **el
día anterior al ancla** si el plan empieza hoy o más adelante. Ese segundo caso
es el rango vacío —`vigente_hasta < vigente_desde`—, que es como se dice "no
propuso nada", y `planVigente` lo trata como no vigente. Antes el corte no
podía ir más atrás que el ancla, porque el check de la tabla pedía
`vigente_hasta >= vigente_desde`: un plan creado y eliminado el mismo día
quedaba cerrado **en** su ancla, o sea proponiendo ese día y listándose como
vivo, y desde la app eliminar no se notaba. El check pasó a admitir un día
antes del ancla y nada más
(`20261221000000_plan_cerrado_antes_de_empezar.sql`): más atrás no significa
nada y taparía un error de cálculo.

**El `desde` de un "editar de aquí en adelante" cuenta como cambio cuando
adelanta el ancla.** `validarCambioDePlan` rechaza un `PATCH` que no cambie
ningún campo del plan, y `desde` no es uno de ellos: es el parámetro que
distingue esta acción de las otras. Pero con `p_desde <= vigente_desde` la
función de Postgres no parte el plan —no hay historia que preservar— sino que
lo edita en el lugar y le mueve el ancla, así que mover el comienzo **es** un
cambio aunque ningún campo cambie. Igual o posterior al ancla sigue sin contar:
eso parte el plan en dos tramos, y dos tramos idénticos no cambian nada.

**Qué día del período propone un plan** lo dice su regla de repetición, cuatro
columnas nullable: `dia_de_la_semana` (0 domingo a 6 sábado, como `getUTCDay()`
y como el parser), `semana_del_mes` (1 a 4, o `-1` para la última, nunca 5),
`dia_del_mes` y `mes_del_anio`. **En `null` significan "derivá del ancla"**, que
es lo que el cálculo hacía cuando la regla no existía, así que un plan viejo
propone lo mismo que siempre. **El ancla pasó de ser la única fuente de la regla
a ser su default: la regla gana, y `vigente_desde` solo dice desde cuándo.** La
ocurrencia 0 sigue siendo el ancla tal cual, cumpla la regla o no, porque un
plan atado a un movimiento cierra esa fecha como primera ocurrencia confirmada
(`fecha_prevista = vigente_desde`) y una regla que la moviera dejaría esa
decisión apuntando a una fecha que el plan no propone. Dos checks la cuidan: uno
de rangos y otro de coherencia por frecuencia —un plan semanal solo lleva día de
la semana, y en mensual y anual las dos formas del día son excluyentes—, porque
una regla incoherente no falla al escribirse sino meses después, al derivar las
fechas. **Agregarle un parámetro a una función de Postgres la sobrecarga en vez
de reemplazarla**, y PostgREST elige según los nombres de los argumentos que le
manden. De ahí dos cosas: la API manda **siempre** los cuatro parámetros de la
regla, con `null` cuando no hay (`api/src/recurrencias/columnas.js`), porque
mandarlos solo a veces dejaría un `PATCH` cayendo en la función vieja, guardando
el plan sin regla y respondiendo 200; y las dos versiones de
`editar_recurrencia_desde`, `atar_recurrencia_a_movimiento` y
`crear_movimiento_con_recurrencia` **convivieron** mientras la regla llegaba a
producción, porque la migración la aplica una persona y el deploy sale al
mergear a `main`, así que borrar la firma vieja rompe el hueco entre los dos
momentos. **Las viejas se borraron el 17-dic-2026**, una vez cerrado ese hueco
(`20261217000000_borrar_firmas_viejas_recurrencia.sql`): hoy hay una sola
versión de cada una y es la que lleva los cuatro parámetros. El `drop` de una
sobrecarga tiene que nombrar los tipos de los argumentos, que es lo único que la
distingue de la otra.

Las preferencias del perfil (`public.preferencias`) llevan **dos campos por
flag**: `habilitado` es el entitlement, que decide el plan, y `activo` la
preferencia, que decide el usuario. El `PATCH` solo acepta `activo` y `zona`.
Hasta el primer guardado no hay fila y el `GET` devuelve los defaults, que están
en `api/src/perfil/preferencias.js` y en el schema. Los flags son tres:
`categorias`, `metodos` y `recurrencias`. Los dos primeros nacen en
`activo: false` porque la v1 sale sin ellos; **`recurrencias` nace en `true`**,
porque la función ya estaba en uso cuando se le agregó el flag y un default
apagado se la habría apagado a quien ya tenía planes creados.

`PATCH /movimientos/:id` es la **edición a mano**, y ahí **no corre el parser**: el
usuario corrige campos sueltos, no escribe una línea. `input_original`, `zona` y
`hoy_resuelto` quedan como están —siguen describiendo lo que la persona
escribió— y lo que cambia es el movimiento derivado de eso. Por eso la fila
lleva `campos_editados`: los nombres de los campos que el usuario corrigió él
mismo. **Un reclasificar masivo tiene que saltearse los campos que estén ahí**,
o le pisa la corrección, y después no hay forma de distinguir "quedó así porque
la puso el parser" de "quedó así porque la arreglé". Es un arreglo de nombres y
no un booleano por la misma razón que las preferencias llevan dos campos por
flag. Las reglas de qué se puede editar están en `packages/core/ediciones.js`
(`validarCambioDeMovimiento`), porque valen igual en la API y en la app.

Las dos rutas de `POST` aceptan `zona` (IANA) en el cuerpo y caen a
`APP_TIMEZONE` si no viene. El contexto que se usó se guarda en la fila pero
**no** se devuelve: la respuesta es un contrato que mobile tipa en
`packages/core/index.d.ts`.

Las respuestas son `{ ok, errores: string[], ... }`. El detalle del error va en
`errores` (plural); `error` en singular aparece solo en los 401. Un cliente que
lee `error` se queda sin el mensaje: ya pasó.

Helmet, `express-rate-limit` con cupos por ruta, `trust proxy` (sin eso `req.ip`
es la del proxy de Render y todos comparten cupo), cuerpo limitado a 10kb, y
Sentry opcional — sin `SENTRY_DSN` la API arranca igual y no manda nada.

### `web`

Next.js en Vercel. **El trabajo está en pausa**: no tiene auth y no se toca
salvo pedido explícito. El único check que corre sobre ella es el lint.

### Migraciones

`supabase/migrations/`, con el Supabase CLI. Las aditivas son seguras siempre;
las que no lo son van después de que el release esté en producción.

---

## Comandos (desde la raíz)

```
npm install
npm test                       # tests del core, de la API y de mobile
npm run lint                   # eslint de web
npm run typecheck              # tsc de mobile
npm run tokens:css             # regenera mobile/global.css desde los tokens
npm run tokens:css:check       # falla si quedó desincronizado
npm run tailwind:content:check # falla si Tailwind dejó de escanear una carpeta
npm run changelog:check        # falla si una entrada nueva de CHANGELOG rompe el formato

npm run api                    # API en watch
npm run web
npm run cli                    # parser interactivo en la terminal
```

Mobile se levanta desde su carpeta: `cd mobile && npm start`.

---

## Ramas, CI y deploy

| Rama | Qué despliega |
|------|---------------|
| `development` | nada; es la rama de integración |
| `main` | producción: Render despliega la API solo desde acá |

El trabajo va en PRs hacia `development`. Un release es un PR aparte de
`development` hacia `main`. Antes de decir que algo está en producción hay que
confirmar que está en `main` **y** que el deploy terminó: estar mergeado a
`development` no es estar liberado.

CI (`.github/workflows/ci.yml`) corre en los PR y los push a `development` y a
`main`, en un solo job: `npm ci`, tests, lint, typecheck y los checks de tokens,
de Tailwind y del formato de los CHANGELOG. Los de tokens y Tailwind están
porque ya fallaron callados — un glob que quedó fuera de la config de Tailwind
dejó de generar 21 reglas de estilo con CI verde.

Un check nuevo no es obligatorio solo por existir: hay que agregarlo al ruleset
de la rama desde la interfaz de GitHub.

---

## Convenciones del repo

- **Español** en nombres de archivos, funciones, variables y comentarios del
  código nuevo. Hay código viejo en inglés; no se renombra de paso.
- **Los comentarios explican por qué**, no qué hace la línea. El estilo del
  repo es dejar escrito el problema que el código evita, para que nadie lo
  "simplifique" de vuelta.
- **El `CHANGELOG.md` solo se agrega**: nunca se modifica ni se borra una
  entrada existente, ni se reescriben fechas. Un conflicto contra
  `development` tiene que resolverse quedando solo líneas `+`. El formato está
  más abajo, en "Changelogs". La regla es sobre **lo que queda mergeado**: una
  entrada escrita en un PR todavía abierto se puede corregir o sacar, porque es
  parte del cambio que se está proponiendo y nadie la leyó todavía.
- **Un fix visual va al componente o al token**, no a la pantalla. Si aplica a
  más de una pantalla, va al componente compartido o a `packages/ui/tokens.js`;
  si aplica a una sola, se arregla ahí pero consumiendo un token que ya existe,
  nunca un valor hardcodeado. No se inventa una abstracción nueva para un solo
  caso de uso.
- **Nada de URLs de sesión** en commits ni en descripciones de PR.
- **Archivos generados no se editan a mano**: hoy, `mobile/global.css`.
- **El lockfile tampoco**: para resolver un conflicto, tomar el de
  `origin/development` y correr
  `npm install --package-lock-only --ignore-scripts` con los `package.json` ya
  mergeados.

---

## Changelogs

Uno por salida. Un cambio va al de su salida y nada más: duplicarlo hace que
los dos archivos dejen de ser confiables.

| Archivo | Qué lleva |
|---------|-----------|
| `mobile/CHANGELOG.md` | Solo mobile. **Es el que alimenta las notas de versión de las stores.** |
| `web/CHANGELOG.md` | Solo web. En pausa, todavía sin versiones. |
| `CHANGELOG.md` (raíz) | Lo transversal: `packages/`, `api`, `supabase/`, CI, tooling, el repo. |

Formato Keep a Changelog, estricto:

```
## [1.6.0] - 2026-04-02
### Added
- ...

### Changed
- ...
```

El encabezado de versión es exactamente `## [x.y.z] - AAAA-MM-DD`. Debajo van
solo `### Added`, `### Changed`, `### Deprecated`, `### Removed`, `### Fixed` o
`### Security`, **una sola vez cada una**: si una versión ya tiene `### Changed`,
la entrada nueva se suma a esa sección y no se abre otra. Las versiones van de
la más nueva a la más vieja, y lo que no se liberó todavía va arriba de todo en
`## [Unreleased]`.

Lo verifica `npm run changelog:check` en CI
(`scripts/verificar-changelogs.mjs`).

`mobile/CHANGELOG.md` se había escrito meses sin este formato: versiones fuera
de orden, siete secciones repetidas dentro de una misma versión, `\n` literales
y un segundo encabezado en medio del archivo. Se reordenó una vez, en el PR #71
y por pedido explícito, usando las fechas que ya estaban escritas (coinciden con
el historial de git, no se inventó ninguna) y sin reescribir el texto de ninguna
entrada. **Esa fue la excepción, no el precedente**: de ahí en adelante vale la
regla de siempre, una entrada ya mergeada no se toca.

---

## Aprendizajes

`docs/aprendizajes.md` guarda las veces que algo de este stack no se comportó
como se esperaba.

Se escribe **solo cuando algo sorprendió**: estaba roto y no daba ningún error,
o la causa real no era la obvia. No va una entrada por PR — un cambio que salió
como estaba planeado deja una entrada de CHANGELOG, no un aprendizaje.

Cinco puntos, cortos: síntoma como lo vio quien lo reportó, causa real, por qué
no se notaba, arreglo, y la regla que queda. **Nada de logs de comandos ni
listas de archivos tocados**: eso es lo que volvió inservible al `REPORT.md` que
este archivo reemplaza.

Lo escribe el hilo que resolvió el problema, en el mismo PR del arreglo.

Ahí van los aprendizajes **de Saldai** (el stack, Expo, NativeWind, Express,
Supabase, los tokens). Los **portables**, los que valen para cualquier
proyecto, van al documento vivo de la auditoría y no al repo.

---

## Antes de abrir un PR

1. `npm test`, `npm run typecheck` y `npm run lint` en verde.
2. Si se tocaron tokens: `npm run tokens:css` y commitear `mobile/global.css`.
3. Si se movieron o agregaron carpetas con clases de Tailwind:
   `npm run tailwind:content:check`.
4. Entrada nueva en el `CHANGELOG.md` que corresponda (ver "Changelogs"),
   agregando, y `npm run changelog:check` en verde.
5. Si algo sorprendió por el camino, entrada en `docs/aprendizajes.md`.

Que CI esté verde no dice nada de cómo se ve algo: ni el typecheck ni un
`expo export` abren la app. La verificación visual la hace una persona en el
teléfono.
