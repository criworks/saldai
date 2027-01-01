# CLAUDE.md — Saldai mobile (Expo / React Native)

Guía para trabajar en `mobile/`. La app funciona y está conectada a la API y a
Supabase: acá se edita, se extiende o se refactoriza sin romper lo que ya
funciona. Lo transversal del monorepo está en el `CLAUDE.md` de la raíz.

Si algo de este archivo quedó desactualizado respecto del código, corregirlo es
parte del cambio.

**Antes de editar:** leer el archivo completo, ver qué contextos, consultas y
servicios usa, y preservar los nombres de export que otros archivos importan.

---

## Stack

| Qué | Con qué |
|-----|---------|
| Framework | Expo 54, React Native 0.81, React 19.1, TypeScript `strict` |
| Navegación | Expo Router 6 (rutas por archivo en `app/`) |
| Estilos | NativeWind 4 sobre Tailwind 3 — `className` con clases Tailwind |
| Íconos | **`phosphor-react-native`**, re-exportados desde `lib/icons.ts` |
| Datos | `@tanstack/react-query` (`lib/consultas.ts`) |
| Primitivos | `@rn-primitives/*` (portal, progress, separator, slot) |
| Variantes | `class-variance-authority` + `tailwind-merge` (`cn` en `lib/utils.ts`) |
| Teclado | `react-native-keyboard-controller` + Reanimated 4 |
| Gradientes | `expo-linear-gradient` |
| Áreas seguras | `react-native-safe-area-context` |
| Sesión | Supabase (`@supabase/supabase-js`) con `expo-secure-store` |
| Fuente | Inter (`@expo-google-fonts/inter`) |
| Tests | Jest + `jest-expo` + `@testing-library/react-native` |

Los íconos **no** son `@expo/vector-icons`. Para usar uno nuevo hay que
agregarlo a `lib/icons.ts`, que les aplica `cssInterop` para que acepten
`className`.

Los imports son absolutos con el alias `@/` (`@/features/movimientos`). El alias
está en `tsconfig.json` y repetido en el `moduleNameMapper` de
`jest.config.js`, porque Jest no lee `tsconfig.json`.

---

## Estructura

Agrupada por feature, no por tipo de archivo.

```
app/                        # Rutas (Expo Router)
  _layout.tsx               # Fuentes, AuthProvider, QueryClientProvider, PortalHost
  (auth)/login.tsx          # Login por OTP de 6 dígitos al email
  (tabs)/index.tsx          # Feed del mes
  (tabs)/captura.tsx        # Captura de movimiento
  (tabs)/meses.tsx
  (tabs)/mes-contable.tsx
  (tabs)/categorias.tsx
  (tabs)/por-categoria.tsx  # El mes sumado por categoría
  (tabs)/por-metodo.tsx     # El mismo mes sumado por método de pago
  (tabs)/configuraciones.tsx
  (tabs)/capacidades.tsx    # General > Capacidades: los switches de las funciones
  (tabs)/recurrencias.tsx   # La lista de planes de recurrencia (se entra desde Capacidades)
  (tabs)/capacidad-categorias.tsx # Las categorías del usuario: la vista completa
  (tabs)/capacidad-metodos.tsx    # Ídem. El prefijo evita chocar con la pestaña categorias
  (tabs)/recurrencia.tsx    # Un plan, con la forma de un movimiento
  (tabs)/movimiento.tsx     # Un movimiento: por confirmar o registrado
  (tabs)/cuenta.tsx
  playground.tsx            # Pruebas de UI (solo en dev con mocks)
features/movimientos/            # Estado, componentes y llamadas de movimientos
features/categorias/        # Las categorías del usuario: la fila, el modal y sus llamadas
features/metodos/           # Los métodos de pago del usuario: la fila, el campo y sus llamadas
features/recurrencias/      # Planes, propuestas pendientes y confirmación
features/auth/              # Lo mismo para la sesión
components/ui/              # Solo primitivos sin dominio
lib/                        # icons, consultas (react-query), funciones (flags), theme, utils
services/supabase.ts
services/mocks/             # Reemplazo de Supabase y de la API en modo mock
constants/theme.ts          # Campos de la captura; re-export de core y de tokens
scripts/                    # Generador y verificador de global.css y de Tailwind
```

Cada feature expone su superficie en un `index.ts` y las pantallas importan solo
eso: así reacomodar una feature por dentro no toca las rutas. No importar desde
los archivos internos de una feature. **Un componente va en la feature de la que
habla**, no en la que lo abrió primero: `CampoDeCategoria` vivía en
`features/movimientos/` porque nació con el selector de la captura, y mientras
estuvo ahí el modal de categorías no se podía escribir sin que las dos features
se importaran entre sí.

En `components/ui/` van solo los primitivos sin dominio (`Alert`, `Input`,
`BotonLimpiar`, `MenuItem`, `button`, `text`…). Un componente que lee un
contexto de movimientos pertenece a `features/movimientos/componentes/`.

**Los modales suben desde abajo y todos comparten `ModalInferior`**: la hoja, el
fondo y el tocar-fuera-para-cerrar están ahí una sola vez. `ConfirmationModal`
—icono, frase y un botón— y `ModalDeCategorias` se arman arriba de ella. Va por
un `Portal` porque un modal abierto desde dentro de un `ScrollView` o de algo
que se anima con el teclado hereda esas transformaciones y queda a medio
dibujar; el host del portal es el último hijo del layout raíz, así que la hoja
se dibuja sobre todo, el footer incluido.

**No es un `Modal` de React Native, y es a propósito.** Un `Modal` abre una
ventana aparte, y el teclado que se abre adentro pertenece a esa ventana: el
`KeyboardProvider`, que está en el layout raíz, no lo ve. Con un modal que
tiene un campo de texto —el de categorías— eso rompía dos cosas del diseño a la
vez, porque las dos se mueven contra la altura del teclado: la pantalla de
atrás no se corría hacia arriba y el footer no se iba. Siendo una capa de la
misma ventana el teclado es uno solo, todo acompaña, y la hoja se apoya sobre
él con un `paddingBottom` animado. Lo que hay que atender a mano es el botón
atrás de Android, que antes resolvía `onRequestClose`.

Dentro de `features/movimientos/` hay tres archivos que son del dominio y no de
una pantalla, y están ahí porque antes estaban copiados en cada una:

- `fechas.ts` — pasar entre `AAAA-MM-DD` y `Date` (`new Date('2026-03-05')` se
  lee en UTC y en Chile corre el día para atrás), el "Hoy"/"Ayer" que usan el
  chip de la captura y los encabezados del listado, y el fin de un mes.
- `agrupacion.ts` — `agruparPorDia`, que agrupa por fecha lo que cae en un día.
  Es genérico porque bajo un encabezado caen dos cosas: un movimiento y una
  propuesta por confirmar.
- `accionesDeLaBarra.ts` — los dos botones de la barra de abajo. La barra la
  dibuja el footer de la app, que sabe en qué ruta está, y el tap llega a la
  pantalla como un evento de `DeviceEventEmitter`. Una pantalla los toma con
  `useAccionesDeLaBarra(guardar, descartar)`, que **se suscribe solo mientras la
  pantalla está en foco** (`useFocusEffect`) y lee los handlers de un ref. Las
  dos cosas importan: `movimiento` y `recurrencia` son rutas de las tabs y
  quedan montadas, así que sin el foco un tap llega también a la otra —y el
  tacho terminaba un plan que nadie estaba mirando—; y sin el ref el check
  guardaría el borrador del primer render.

**Los dos desgloses del mes son pantallas gemelas.** `por-categoria` y
`por-metodo` suman el mismo mes, cambiando con qué campo agrupan, y los dos
derivan la cuenta de los movimientos que `MovimientosContext` ya tiene en
caché: no son otra consulta, así que el mes elegido se arrastra solo. La
diferencia es el orden de las filas: las categorías van por monto y los métodos
en el orden del catálogo de `@saldai/core`, porque son dos filas fijas y
ordenarlas por lo gastado las haría cambiar de lugar de un mes a otro. Tocar
una fila deja el listado filtrado por ella.

**El footer entra y sale de los desgloses con un icono, no con un chip.** La
fila de "En curso" lleva al lado un `FadersHorizontal`: desde el listado entra
al primer desglose disponible y desde un desglose vuelve al listado. El
destino **no** es `por-categoria` fijo, porque con las categorías apagadas esa
pantalla solo sabe decir que están apagadas. Los nombres de los dos desgloses
van en una fila propia que **solo se dibuja dentro de un desglose**, en el
mismo lugar que ocupan las burbujas en el listado: nunca las dos filas a la
vez, así el footer mide lo mismo en las tres vistas y las listas reservan abajo
un solo número.

**Los dos filtros del listado son excluyentes**, y lo garantiza
`FilterContext` y no cada pantalla. El footer tiene una sola fila de burbujas:
muestra las de categoría, y las de método —EF y TC— **solo mientras el filtro
de método está puesto**, porque al método se llega desde su desglose y lo que
hace falta en el listado es poder soltarlo. Con los dos filtros puestos a la
vez uno quedaría sin burbuja con la que soltarse, y el mes recortado sin forma
de volver atrás.

**La flecha de volver del footer también sale de la ruta.** Hay tres grupos:
`zona-horaria` y `capacidades` vuelven a configuraciones, que es de donde se
entra; `movimiento` y `recurrencia` hacen `goBack()`; y las páginas de una
capacidad (`capacidad-categorias`, `capacidad-metodos`) hacen `goBack()`
también, **y no navegan a un lugar fijo**, porque a Categorías se llega desde
Capacidades y además desde el `+` del selector de la captura: mandarla a
configuraciones perdería el movimiento que está esperando. Esas dos páginas
tampoco llevan la fila de filtros del mes ni el `+` de la derecha, igual que
`capacidades`.

**Volver sale de `features/navegacion` y no del navegador.** En un navegador de
tabs "atrás" no es una pila de pantallas: `goBack()` lo resuelve el
`backBehavior`, que por defecto es `firstRoute` —la primera pestaña, acá el
listado del mes— y con `history` ordena las pestañas visitadas, que tampoco es
lo que el usuario entiende por volver. Con las pantallas de detalle montadas
como tabs ocultas eso se nota en cada salida: eliminar una recurrencia abierta
desde Recurrencias dejaba al usuario en el listado del mes. `HistorialDeRutas`
guarda las rutas por las que pasó y `useVolver()` hace `replace` a la anterior;
lo usan `movimiento`, `recurrencia` y la flecha del footer. Es una pila de
rutas **sin parámetros**: las pantallas desde las que se entra a un detalle no
los usan. El `<Tabs>` conserva `backBehavior="history"` por el botón atrás de
Android, que no pasa por acá.

Los tests viven en `__tests__/` al lado de lo que prueban.

---

## Datos

Todo pasa por react-query. `lib/consultas.ts` tiene el cliente y, en `llaves`,
las llaves de caché — una llave escrita a mano en dos pantallas es una caché
que no se invalida, así que las llaves nuevas van ahí.

Los defaults que vale conocer: `staleTime` 60s (un mes ya cargado se muestra al
toque y se revalida en segundo plano), `gcTime` 30min, dos reintentos para las
queries y **cero para las mutaciones** (reintentar a ciegas un `POST /movimientos`
puede duplicar el movimiento). `refetchOnWindowFocus` está en `false` porque React
Native no tiene foco de ventana: el refetch al volver a una pantalla lo maneja
cada pantalla con `useFocusEffect`.

Las llamadas están en `features/movimientos/api.ts`. Van con
`Authorization: Bearer <access_token>` de la sesión de Supabase; sin eso la API
responde 401. El mensaje de error se saca con el helper `mensajeDeError`, que
lee `errores` (plural) y cae a `error` solo para los 401 — si se agrega una
llamada, usar ese helper y no leer el cuerpo a mano.

Los tipos de las respuestas vienen de `@saldai/core`
(`MovimientosDelMes`, `TotalesAnuales`, `MovimientoCreado`, `MovimientoCambiado`). No
redeclararlos acá.

Editar y eliminar un movimiento van por `useMovimiento()`, y las dos mutaciones
invalidan el **prefijo** de las llaves (`llaves.todosLosMovimientos()`) y no la de un
mes: cambiarle la fecha a un movimiento lo mueve de mes, así que las llaves
afectadas son dos y la de origen la pantalla no la tiene a mano. react-query
vuelve a pedir solo las consultas activas, así que no es una ráfaga de pedidos.

Las recurrencias van por `useRecurrencias()` y las propuestas pendientes por
`usePropuestas()`, las dos en `features/recurrencias`. Confirmar invalida
además el prefijo de los movimientos: el movimiento que se crea puede caer en un mes
que no es el que está en pantalla, porque se confirma la propuesta de marzo en
abril. Omitir no crea movimiento, así que no toca la caché de movimientos. Crear o
editar un plan invalida también las propuestas: un plan nuevo propone desde su
fecha ancla, que puede ser pasada.

La ventana de las propuestas la decide `usePropuestas()` y no cada pantalla, con
`ventanaDePropuestas(mes, anio)`: llega al fin del mes que se está mirando y
nunca antes de hoy. Va en la llave de caché, y es lo que deja que el listado del
mes y la vista de una propuesta lean la **misma** consulta — con una ventana por
pantalla quedarían en llaves distintas, y abrir una propuesta de fin de mes
desde la lista caería en una caché que no la tiene.

Lo que viaja en el `PATCH` es **solo lo que cambió** (`cambioPendiente`, en
`features/movimientos/edicion.ts`): la API marca como editados a mano los campos que
recibe, y esa marca decide si un reclasificar masivo puede tocar la fila.

**Confirmar una propuesta pasa por esas mismas funciones**, pasándoles
`propuesta.movimiento` —el movimiento que crearía confirmarla sin tocar nada—
como sujeto: confirmar es corregir un movimiento, y la regla de qué viaja es la
misma. La feature de recurrencias tenía su propia copia y era una regla que se
iba a separar de a un arreglo.

---

## Variables de entorno

En `mobile/.env`, con prefijo `EXPO_PUBLIC_` (ver `.env.example`):

- `EXPO_PUBLIC_API_URL` — base de la API.
- `EXPO_PUBLIC_SUPABASE_URL`, `EXPO_PUBLIC_SUPABASE_ANON_KEY`.
- `EXPO_PUBLIC_USE_MOCKS` — `'true'` reemplaza Supabase y la API por
  `services/mocks/` y habilita el playground. Solo para desarrollo y QA.

Quedan **horneadas en el bundle** y Metro las cachea: después de cambiar una hay
que correr `npm run start:clear`, no alcanza con guardar. Para un build de EAS
no se leen de acá: hay que tenerlas en el environment correspondiente del
dashboard de Expo, porque el bundle se arma en la nube.

---

## Variantes de la app

`app.config.js` lee `app.json` y cambia la identidad según `APP_VARIANT`, que
declaran los perfiles de `eas.json` y los scripts de `package.json`:

| `APP_VARIANT` | package / bundle id | Nombre | Scheme |
|---|---|---|---|
| `development` | `com.crirun.saldai.dev` | Saldai (Dev) | `saldai-dev` |
| sin valor (preview y producción) | `com.crirun.saldai` | Saldai | `saldai` |

Así el development build convive en el teléfono con el APK de `preview`, que es
el que funciona sin el dev server. El dev client **no trae el JS adentro**: lo
baja del Metro local, así que cualquier cambio de JS, TS, estilos o tokens se ve
al guardar. Solo hace falta un build nuevo si cambia código o dependencias
nativas.

---

## Cuándo hace falta un build nuevo

El development build se reinstala **solo si cambió algo que vive en el binario**.
Todo lo demás (JS, TS, estilos, tokens, `packages/core`, assets ya
referenciados) se ve al guardar, contra el Metro local.

Hace falta un build nuevo cuando:

- Se agrega, se saca o se sube de versión una dependencia con código nativo.
  Las principales hoy: `react-native-keyboard-controller`,
  `react-native-reanimated`, `react-native-screens`, `react-native-svg`,
  `react-native-safe-area-context`, `expo-secure-store`, `expo-font`,
  `expo-linear-gradient`, `expo-navigation-bar`,
  `@react-native-community/datetimepicker`.
- Cambia en `app.json` o `app.config.js` algo que toca el binario: `plugins`,
  `package` / `bundleIdentifier`, `scheme`, iconos y splash,
  `edgeToEdgeEnabled`, `androidNavigationBar`, `newArchEnabled`, permisos.
- Sube el SDK de Expo o la versión de React Native.

No hace falta cuando cambia `mobile/.env`: eso pide `npm run start:clear`,
porque las `EXPO_PUBLIC_*` se hornean en el bundle y Metro las cachea.

Para esos rebuilds, `npx expo run:android --device` en la máquina de crim
compila en minutos porque Gradle cachea entre builds, mientras que cada build de
EAS arranca de cero en una máquina efímera. El proyecto no versiona
`mobile/android` ni `mobile/ios`: `run:android` corre `prebuild` y las genera la
primera vez, y esas carpetas no se commitean. EAS queda para el primer dev
client de un dispositivo y para los APK de `preview`.

---

## Flags de producto

Las tres funciones conmutables —categorías, métodos de pago y recurrencias—
salen de las **preferencias del perfil**, que trae `usePreferencias()` de
`features/perfil`: `categoriasVisibles`, `metodosVisibles` y
`recurrenciasVisibles` ya vienen resueltos, porque una función se ve cuando el
perfil **puede** (`habilitado`, lo decide el plan) y el usuario **quiere**
(`activo`, lo decide él en Configuraciones → General → Capacidades). Esa cuenta
se hace una vez en el hook y no en cada pantalla, que es como terminarían
difiriendo.

Los defaults del hook se aplican **flag por flag** y no reemplazando el objeto
entero: una API más vieja que la app responde sin el flag que se agregó
después, y leer `datos.recurrencias.habilitado` sobre un `undefined` rompe la
pantalla. Pasa de verdad, porque la app se actualiza por la store y la API por
un deploy, y no en ese orden.

Antes eran `CATEGORIAS_VISIBLES` y `METODOS_VISIBLES`, constantes de
`lib/funciones.ts`: de compilación e iguales para todos, así que prender una
función pedía publicar una versión nueva en las stores. Ese archivo ya no existe.

El default de categorías y métodos sigue siendo apagado, y por dentro todo
sigue funcionando: la API guarda la categoría igual. **No prenderlas de paso.**
Con categorías apagada la app es la puerta de entrada que se pensó: el usuario
registra montos y todo queda en "Sin categoría", porque desde que el catálogo
fijo se deprecó no hay ninguna categoría hasta que él la cree.

**El `+` del selector de la captura abre `ModalDeCategorias`**, que sube con la
fila nueva ya abierta y deja la categoría creada elegida en el movimiento. **Es
un modal y no una pantalla a propósito**: el movimiento se está escribiendo, y
navegar lo saca de la vista; además el nombre vuelve por un callback y no hay
que inventar cómo mandarle algo a la pantalla anterior, que con `goBack()` no se
puede. **Muestra el título y nada más que la fila que se está creando**: llegó
a listar las que ya existen, para no crear una repetida, y se sacaron porque
entre el teclado y la hoja hay un movimiento a medias y cada fila lo tapa un
poco más. Verlas, editarlas y borrarlas es cosa de la vista completa, donde no
hay nada abajo que tapar. Los dos usan la misma `CampoDeCategoria`, así que
escribir una categoría se siente igual por los dos lados.

**Recurrencias es la excepción y nace en `activo: true`**: la función ya estaba
en uso cuando se le agregó el flag, así que un default apagado se la habría
apagado a quien ya tenía planes creados. Lo que apaga es el bloque de
propuestas por confirmar de `app/(tabs)/index.tsx`, que es lo único que la
función le pide a la persona.

---

## Reglas

### Nunca
- Tags HTML: `<div>`, `<span>`, `<a>`, `<button>`, `<p>`.
- Librerías de UI de terceros (NativeBase, Tamagui, NativeWindUI Pro).
- Instalar dependencias sin pedirlo. Una con código nativo obliga a un build
  nuevo, así que no entra sin avisar.
- Tocar `app.json`, `app.config.js`, `eas.json`, `babel.config.js`,
  `metro.config.js`, `tailwind.config.js` o `package.json` sin que se pida.
  `jest.config.js` tampoco, con una excepción: una dependencia en ESM tiene que
  estar en su `transformIgnorePatterns`, o cualquier test que la importe
  —aunque sea indirectamente, por el `index.ts` de una feature— falla al
  parsear y el suite entero no corre. Pasó con `@rn-primitives`, el `Portal` de
  los modales.
- Editar `global.css` a mano: es generado, y CI lo verifica.
- Romper rutas existentes de Expo Router.
- Dejar errores de `tsc`.

### Siempre
- Primitivos de RN: `<View>`, `<Text>`, `<ScrollView>`, `<Pressable>`,
  `<FlatList>`, `<TextInput>`.
- `<Pressable>` en vez de `<TouchableOpacity>`.
- `SafeAreaView` de `react-native-safe-area-context`.
- `<FlatList>` para listas largas, no `<ScrollView>` con `map`.
- Clases con nombre semántico, no valores sueltos.

---

## Patrones del diseño

**Una lista de switches que además navega** (hoy, Capacidades): el switch
prende la capacidad y **todo el resto del container entra a configurarla**, con
el **chevron al final de la fila**, igual que en una fila sin switch. Lo hace
`MenuItem`, que lo pone siempre en el mismo lugar, así que una fila nueva no
tiene que acordarse. Una fila que no lleva a ninguna parte va con
`hideChevron`: el chevron es lo único que dice que se puede entrar, así que
no puede estar en una fila que no entra a nada.

El chevron estuvo pegado al título entre el 20-nov y el 19-dic-2026, para que
no se leyera como un control del switch que tiene al lado. Volvió al final
cuando se decidió que **cada capacidad tiene su propia página**: con el chevron
en el mismo lugar en todas las filas de la lista no hay una fila distinta que
explicar. **Se entra con la capacidad apagada igual**, que antes tampoco se
podía: la página es donde se ve qué hay guardado, y es lo que se quiere mirar
antes de prenderla.

**Un método de pago no es una categoría con otro nombre.** Las dos pantallas
de capacidad son gemelas —agregar no depende del switch, editar reusa la fila
con la que se crea, cancelar devuelve lo que estaba—, pero un método lleva
**dos caracteres que escribe el usuario** y un nombre largo, y no lleva emoji.
Por eso en `CampoDeMetodo` la burbuja **sí es un campo de texto normal**, con
su caret a la vista, al revés que la del emoji de `CampoDeCategoria`, que lo
esconde para leerse como un botón: ahí el teclado era un rodeo para elegir un
emoji, y acá es donde de verdad se escribe. Lo que entra se fuerza a mayúsculas
y se filtra a letras y números, que es lo que acepta el check de la base.

**Prender Métodos de pago siembra EF y TC**, y la llamada va en los **dos**
lugares donde está ese switch —`capacidades` y `capacidad-metodos`— porque es
el switch el que lo decide, no la pantalla: prenderlo desde la lista y
encontrar la página vacía al entrar sería la capacidad a medias. La idempotencia
no está acá sino en la base, en `preferencias.metodos_sembrados`.

**El footer y la barra de navegación de Android.** El footer (`GradientFooter`)
está en `position: absolute`: no empuja el contenido, lo tapa, y su degradado es
una vista que recibe el toque, así que lo que queda debajo se ve pero no se
puede tocar. Cada lista reserva ese espacio abajo con las constantes de
`features/movimientos/espacioDelFooter.ts` —`ESPACIO_PARA_EL_FOOTER` para los
listados del mes, que llevan las burbujas de categoría, y
`ESPACIO_PARA_EL_FOOTER_SIMPLE` para las pantallas de ajuste— **más
`insets.bottom` siempre**: la app es edge-to-edge, se dibuja debajo de la barra
de navegación del sistema y el footer se corre hacia arriba tanto como mida esa
barra, que va de unos 24 px con gestos a unos 48 con los tres botones. Un número
fijo ahí es un bug esperando a un teléfono con la otra navegación. Lo mismo vale
para cualquier hoja que suba desde abajo (`ModalInferior`): el espacio va en su
contenido y no en el contenedor, para que el fondo siga llegando al borde.

Que esa barra **no se vea blanca sobre la app oscura** son dos cosas, y ninguna
es un color: bajo edge-to-edge Android ignora el color de la barra.
`androidNavigationBar.enforceContrast` en `false` (en `app.json`) le saca el velo
translúcido que el sistema le pone encima para que sus botones contrasten, y
`NavigationBar.setButtonStyleAsync('light')` en el layout raíz fuerza los iconos
claros. La llamada en código no es redundante con `barStyle`: `barStyle` escribe
`windowLightNavigationBar` en el tema de la app, y el tema del que hereda ya lo
trae en `true` con el teléfono en modo claro, así que sacarlo del nuestro no
apaga el del padre.

---

## Estilos y tokens

La fuente de verdad es `packages/ui/tokens.js`; `constants/theme.ts` re-exporta
lo que las pantallas necesitan. De los tokens salen, generadas, las clases de
`tailwind.config.js` y las variables de `global.css`.

Eso significa que **se usa el nombre, no el hex**: `bg-background`,
`text-foreground`, `text-muted-foreground`, `bg-card`, `border-border-active`,
`h-control`. Un `bg-[#111217]` escrito a mano es el mismo color pero fuera del
sistema, y es lo que se desincroniza cuando el token cambia. Tipografía,
spacing y radios igual: la escala está en los tokens.

Para cambiar un color: cambiarlo en `packages/ui/tokens.js`, correr
`npm run tokens:css` desde la raíz y commitear `mobile/global.css`.

Los tokens solo tienen el color y el emoji de los nombres del catálogo viejo
(`COLORES_CAT`, `EMOJIS_CAT`, `categoryColor`, `categoryEmoji`), que es lo que
queda guardado en los movimientos de antes. **Una categoría del usuario trae el
suyo**, así que para dibujar una va `emojiDeCategoria(nombre, categoriasPropias)`
de `features/categorias`, nunca `categoryEmoji` a secas: con eso, cualquier
categoría que él haya creado se dibujaba con el comodín 💸. Lo usan el selector
de la captura, las burbujas del filtro del mes y la fila del listado; `ExpenseItem`
lo recibe ya resuelto por prop, para que la fila se pueda dibujar sin consultas.
Para un color translúcido, `withAlpha`, no un `rgba(...)` a mano.

Un fix visual que aplica a más de una pantalla va al componente compartido o al
token; uno que aplica a una sola se arregla ahí, pero consumiendo un token que
ya existe.

---

## Comandos

```
npm start            # dev client contra el Metro local (APP_VARIANT=development)
npm run start:clear  # igual, limpiando la caché de Metro — tras cambiar el .env
npm run android
npm run ios
npm run typecheck    # tsc --noEmit
npm test             # jest

npm run build:dev:android
npm run build:dev:ios
npm run build:preview:android   # APK con las env vars horneadas, sin dev server
```

El emulador de Android sirve para layout, pero su teclado es el de AOSP: el
teclado y las safe areas (edge-to-edge es obligatorio en SDK 54) se firman en un
teléfono de verdad.

---

## Flujo de trabajo

1. Leer completo el archivo a modificar.
2. Identificar los contextos, las consultas y los servicios que usa.
3. Editar preservando props, callbacks y nombres de export.
4. `npm run typecheck` y `npm test`.
5. Si cambiaron los tokens, `npm run tokens:css` desde la raíz.
6. Si cambió el stack, las rutas, los flags o los tokens, actualizar este
   archivo.
