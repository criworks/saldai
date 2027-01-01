/**
 * Tipos de @saldai/core.
 *
 * El paquete está escrito en JavaScript porque la API lo consume con
 * `require`, así que los tipos van acá. `Movimiento` y `ApiResponse` describen el
 * contrato de la API: mobile los declaraba por su cuenta y así se colaron
 * errores como leer `error` cuando la API responde `errores[]`.
 */

// ── Categorías ─────────────────────────────────────────────────────────────

/** Las siete categorías del catálogo. */
export type Categoria =
  | 'Básicos'
  | 'Suscripciones'
  | 'Mercado'
  | 'Inversión'
  | 'Ocio'
  | 'Delivery'
  | 'Transporte'

/**
 * Lo que puede tener un movimiento en el campo categoría.
 *
 * Acepta cualquier texto, y no solo las del catálogo, porque desde que las
 * categorías las crea el usuario la columna guarda el nombre que él escribió.
 * El `(string & {})` es lo que deja pasar ese nombre sin perder el
 * autocompletado de las conocidas, que es para lo que sirve la unión.
 */
export type CategoriaDeMovimiento = Categoria | 'Sin categoría' | (string & {})

/**
 * Los nombres del catálogo viejo. No son opciones: solo le ponen nombre, color y
 * emoji a lo que quedó guardado en los movimientos de antes.
 */
export declare const CATEGORIAS_HEREDADAS: readonly Categoria[]
export declare const SIN_CATEGORIA: 'Sin categoría'
export declare function categorizar(
  descripcion: string,
  /** Los nombres de las categorías del usuario. Sin ellos no hay nada que adivinar. */
  categoriasPropias?: string[]
): CategoriaDeMovimiento
export declare function esCategoriaValida(
  categoria: unknown,
  categoriasPropias?: string[]
): boolean

// ── Categorías propias ─────────────────────────────────────────────────────
//
// Las que crea el usuario. No reemplazan al catálogo de arriba: ese sigue
// siendo lo que el parser usa para adivinar a partir del item escrito.

/** Una categoría del usuario, tal como la devuelve la API. */
export interface CategoriaPropia {
  id: string
  nombre: string
  emoji: string
  creada_en: string
}

/** El cuerpo de `POST /categorias` y de `PATCH /categorias/:id`. */
export interface NuevaCategoria {
  nombre: string
  emoji: string
}

/** `GET /categorias` */
export interface CategoriasPropias {
  ok: true
  errores: []
  datos: CategoriaPropia[]
}

/** `POST /categorias` y `PATCH /categorias/:id` */
export interface RespuestaDeCategoria {
  ok: true
  errores: []
  datos: CategoriaPropia
}

export declare const NOMBRE_MAX: number
export declare const EMOJI_MAX: number
export declare function normalizarNombreDeCategoria(nombre: unknown): string
export declare function validarCategoriaPropia(
  entrada: unknown
):
  | { ok: true; errores: []; valor: NuevaCategoria }
  | { ok: false; errores: string[]; valor: null }

// ── Emoji ──────────────────────────────────────────────────────────────────

/** `true` si todo lo escrito es emoji y hay al menos un carácter. */
export declare function esSoloEmoji(texto: string): boolean
/** Deja pasar solo el último emoji de lo escrito, y nada si no hay ninguno. */
export declare function soloElUltimoEmoji(texto: string): string

// ── Métodos de pago ────────────────────────────────────────────────────────

/** EF es efectivo y TC tarjeta de crédito. */
export type Metodo = 'EF' | 'TC'

export declare const EFECTIVO: 'EF'
export declare const TARJETA: 'TC'
export declare const METODO_DEFAULT: Metodo
export declare const METODOS_VALIDOS: readonly Metodo[]
export declare const ALIAS_METODOS: Record<string, Metodo>
export declare const NOMBRES_METODOS: Record<Metodo, string>
export declare function normalizarMetodo(raw: string | null | undefined): {
  metodo: Metodo
  advertencia?: string
}
export declare function esMetodoValido(metodo: unknown): boolean

/** Un método de pago que declaró el usuario, como lo devuelve la API. */
export interface MetodoPropio {
  id: string
  /** Los dos caracteres de la burbuja, y lo que guarda `movimiento.metodo`. */
  codigo: string
  nombre: string
  creado_en: string
}

/** El cuerpo de `POST /metodos` y de `PATCH /metodos/:id`. */
export interface NuevoMetodo {
  codigo: string
  nombre: string
}

/** `GET /metodos` y `POST /metodos/sembrar` */
export interface MetodosPropios {
  ok: true
  errores: []
  datos: MetodoPropio[]
}

/** `POST /metodos` y `PATCH /metodos/:id` */
export interface RespuestaDeMetodo {
  ok: true
  errores: []
  datos: MetodoPropio
}

export declare const LARGO_DEL_CODIGO: number
export declare const CODIGO_VALIDO: RegExp
export declare const NOMBRE_DE_METODO_MAX: number
export declare function normalizarNombreDeMetodo(nombre: unknown): string
export declare function normalizarCodigoDeMetodo(codigo: unknown): string
export declare function validarMetodoPropio(
  entrada: unknown
):
  | { ok: true; errores: []; valor: NuevoMetodo }
  | { ok: false; errores: string[]; valor: null }

// ── Montos ─────────────────────────────────────────────────────────────────

export declare const LOCALE: 'es-CL'
/** 12500 → "12.500" */
export declare function formatearNumero(monto: unknown): string
/** 12500 → "$12.500" */
export declare function formatearMonto(monto: unknown): string

// ── Fechas ─────────────────────────────────────────────────────────────────

/** Una fecha en AAAA-MM-DD, que es como la guarda y la devuelve la API. */
export type FechaISO = string

export declare const MESES: readonly string[]
export declare function nombreDeMes(mes: number): string
export declare function abreviaturaDeMes(mes: number): string
export declare function esMesValido(mes: unknown): boolean
export declare function isoAChileno(iso: string | null | undefined): string
export declare function chilenoAIso(fecha: string | null | undefined): FechaISO | null
export declare function mesDeIso(iso: string | null | undefined): number | null
export declare function anioDeIso(iso: string | null | undefined): number | null
/** Rango semiabierto [desde, hasta). */
export declare function rangoDelMes(anio: number, mes: number): { desde: FechaISO; hasta: FechaISO }
export declare function rangoDelAnio(anio: number): { desde: FechaISO; hasta: FechaISO }

// ── Fechas escritas por una persona ────────────────────────────────────────

export declare const ZONA_DEFECTO: 'America/Santiago'
/** El día de hoy en `zona`, como fecha civil anclada a medianoche UTC. */
export declare function hoyCivil(zona?: string): Date
/** Una fecha civil (anclada a medianoche UTC) a AAAA-MM-DD. */
export declare function aIsoCivil(fecha: Date): FechaISO
/** AAAA-MM-DD a fecha civil, o `null` si esa fecha no existe. */
export declare function desdeIsoCivil(iso: string | null | undefined): Date | null
/** Fecha civil anclada a medianoche UTC. `mes` va de 1 a 12. */
export declare function civil(anio: number, mes: number, dia: number): Date
export declare function sumarDias(fecha: Date, dias: number): Date
export declare function diasEnMes(anio: number, mes: number): number
export declare function parsearFecha(
  input: string | null | undefined,
  hoy?: Date
): {
  fecha?: Date
  fechaISO?: FechaISO
  fechaStr?: string
  raw: string
  advertencia?: string
  error?: string
}

// ── Parser ─────────────────────────────────────────────────────────────────

/** De dónde salió la categoría: del campo, inferida del item, o de ninguno. */
export type FuenteCategoria = 'campo' | 'item' | 'ninguna'

/** Lo que el parser saca de un texto, antes de guardarlo. */
export interface MovimientoParseado {
  monto: number
  montoFormateado: string
  item: string
  categoria: CategoriaDeMovimiento
  categoriaSrc: FuenteCategoria
  metodo: Metodo
  /** AAAA-MM-DD, el formato de la columna. */
  fecha: FechaISO
  /** DD/MM/AAAA, para mostrar. */
  fechaFormateada: string
}

export interface ResultadoParseo {
  ok: boolean
  errores: string[]
  advertencias: string[]
  datos: MovimientoParseado | null
}

export declare function parsearMovimiento(
  input: string | null | undefined,
  opciones?: { zona?: string; hoy?: Date; categoriasPropias?: string[] }
): ResultadoParseo

// ── Registro de un movimiento ──────────────────────────────────────────────

/** La zona y el día de referencia con los que se resolvió la fecha. */
export interface ContextoDeRegistro {
  zona: string
  /** El día que el parser usó como "hoy", en AAAA-MM-DD. */
  hoyResuelto: FechaISO
}

export interface ResultadoDeRegistro extends ResultadoParseo {
  contexto: ContextoDeRegistro
}

/** `true` si `Intl` reconoce la zona IANA. */
export declare function esZonaValida(zona: unknown): boolean

/**
 * El único punto de entrada de escritura: parsea y devuelve, además del
 * resultado, el contexto que usó. Una zona que no existe advierte y cae al
 * default en vez de rechazar.
 */
export declare function registrarMovimiento(
  input: string | null | undefined,
  opciones?: { zona?: string; hoy?: Date; categoriasPropias?: string[] }
): ResultadoDeRegistro

// ── Edición a mano de un movimiento ────────────────────────────────────────

/** Los campos que el usuario puede corregir después de registrar. */
export type CampoEditable = 'monto' | 'item' | 'categoria' | 'metodo' | 'fecha' | 'notas'

export declare const CAMPOS_EDITABLES: readonly CampoEditable[]
export declare const LARGO_MAXIMO_ITEM: number
export declare const LARGO_MAXIMO_NOTAS: number

/** `true` si es una fecha real en AAAA-MM-DD: el 31/02 no pasa. */
export declare function esFechaIso(valor: unknown): boolean

/**
 * El cuerpo de `PATCH /movimientos/:id`: solo los campos que cambian. `notas` en
 * `null` o en `''` borra la nota.
 */
export interface CambioDeMovimiento {
  monto?: number
  item?: string
  categoria?: CategoriaDeMovimiento
  metodo?: Metodo
  fecha?: FechaISO
  notas?: string | null
}

export interface ResultadoDeCambio {
  ok: boolean
  errores: string[]
  /** Los campos a guardar, con los nombres del dominio. Vacío si `ok` es false. */
  campos: Record<string, unknown>
  /** Los campos que este cambio toca, para `campos_editados`. */
  editados: CampoEditable[]
}

/**
 * Valida una edición a mano y la deja lista para guardar. Acá **no corre el
 * parser**: el usuario corrige campos sueltos, no escribe una línea.
 */
export declare function validarCambioDeMovimiento(
  cambio: unknown,
  opciones?: { categoriasPropias?: string[] }
): ResultadoDeCambio

/** La unión de lo ya marcado con lo que cambia ahora, sin duplicados. */
export declare function unirCamposEditados(
  previos: readonly string[] | null | undefined,
  nuevos: readonly string[]
): CampoEditable[]

/** `true` si ese campo del movimiento lo corrigió el usuario a mano. */
export declare function fueEditadoAMano(movimiento: unknown, campo: CampoEditable): boolean

// ── Recurrencia con confirmación ───────────────────────────────────────────

/** Cada cuánto propone un plan. */
export type Frecuencia = 'semanal' | 'mensual' | 'anual'

export declare const FRECUENCIAS: readonly Frecuencia[]
export declare const CAMPOS_DEL_PLAN: readonly string[]
export declare const CAMPOS_DE_LA_REPETICION: readonly (keyof Repeticion)[]
/** La regla vacía: "derivá todo del ancla". */
export declare const SIN_REPETICION: Repeticion

/** 0 domingo a 6 sábado, como `getUTCDay()`. */
export type DiaDeLaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6
/** 1 a 4, o -1 para la última. Sin 5: no existe en todos los meses. */
export type SemanaDelMes = 1 | 2 | 3 | 4 | -1

/**
 * Qué día del período propone el plan. El ancla es el **default** de cada
 * campo, no la única fuente: en `null`, ese campo sale del ancla.
 *
 * En un plan mensual o anual las dos formas del día son excluyentes: o
 * `diaDelMes`, o `diaDeLaSemana` con `semanaDelMes`. `mesDelAnio` solo vale en
 * uno anual, y en uno semanal solo vale `diaDeLaSemana`.
 */
export interface Repeticion {
  diaDeLaSemana: DiaDeLaSemana | null
  semanaDelMes: SemanaDelMes | null
  diaDelMes: number | null
  mesDelAnio: number | null
}
/** Tope de fechas que se derivan de un plan en una sola pasada. */
export declare const MAXIMO_DE_OCURRENCIAS: number

/**
 * Un plan de recurrencia como lo guarda y lo devuelve la API.
 *
 * Viaja con la forma de la fila porque es la misma que consumen el core y la
 * app: un solo nombre por campo es un lugar menos donde equivocarse.
 */
export interface Recurrencia {
  id: string
  monto: number
  monto_formateado: string | null
  item: string
  categoria: CategoriaDeMovimiento | null
  categoria_src: FuenteCategoria | null
  metodo: Metodo | null
  notas: string | null
  frecuencia: Frecuencia
  /**
   * La regla de repetición. Cada campo en `null` es "derivá del ancla", que es
   * lo que hacían todos los planes antes de que la regla existiera.
   *
   * Opcionales porque una API más vieja que la app responde sin las columnas
   * —la app se actualiza por la store y la API por un deploy, y no en ese
   * orden—, y el core las lee con `??` justamente para eso.
   */
  dia_de_la_semana?: DiaDeLaSemana | null
  semana_del_mes?: SemanaDelMes | null
  dia_del_mes?: number | null
  mes_del_anio?: number | null
  /** La primera ocurrencia y el ancla de las siguientes. */
  vigente_desde: FechaISO
  /** Último día en que propone, inclusive. `null` = sin fin. */
  vigente_hasta: FechaISO | null
  input_original: string | null
  zona: string | null
  hoy_resuelto: FechaISO | null
  /** El plan que este reemplazó, si salió de un "editar de aquí en adelante". */
  plan_anterior_id?: string | null
  creado_en?: string
  actualizado_en?: string
}

/** El movimiento que crearía confirmar una propuesta sin tocar nada. */
export interface MovimientoPropuesto {
  monto: number
  montoFormateado: string | null
  item: string
  categoria: CategoriaDeMovimiento
  categoriaSrc: FuenteCategoria
  metodo: Metodo
  fecha: FechaISO
  notas: string | null
}

/** Una propuesta pendiente: un plan y una fecha que el usuario no decidió. */
export interface PropuestaPendiente {
  recurrenciaId: string
  /** La fecha que el plan proponía. */
  fecha: FechaISO
  movimiento: MovimientoPropuesto
  recurrencia: Recurrencia
}

/** Las fechas que el plan propone hasta `hasta` inclusive. */
export declare function ocurrenciasDelPlan(
  plan: Recurrencia,
  opciones: { hasta: FechaISO }
): FechaISO[]

/** La ocurrencia número `n` del plan, contando la primera como 0. */
export declare function ocurrenciaNumero(plan: Recurrencia, n: number): Date | null

/**
 * La primera fecha que el plan propone a partir de `desde`, inclusive, o `null`
 * si ya no propone ninguna. Es el `desde` que conserva el día en un
 * "editar de aquí en adelante": con "hoy", el plan se re-ancla en el día en que
 * se editó.
 */
export declare function proximaOcurrencia(
  plan: Recurrencia,
  opciones: { desde: FechaISO }
): FechaISO | null

/** `true` si esa fecha es una de las que el plan propone. */
export declare function esOcurrenciaDelPlan(plan: Recurrencia, fecha: unknown): boolean

/** Las propuestas sin decidir, de la más vieja a la más nueva. */
export declare function propuestasPendientes(
  planes: readonly Recurrencia[],
  decisiones: readonly { recurrenciaId: string; fecha: FechaISO }[],
  opciones: { hasta: FechaISO }
): { recurrenciaId: string; fecha: FechaISO; plan: Recurrencia }[]

/**
 * El movimiento que crearía confirmar, y qué campos difieren del plan. Lo
 * segundo es lo que se guarda en `campos_editados`: un campo igual al del plan
 * no es una corrección.
 */
export declare function movimientoDeLaPropuesta(
  plan: Recurrencia,
  fechaPrevista: FechaISO,
  campos?: Record<string, unknown>
): { movimiento: MovimientoPropuesto; camposEditados: CampoEditable[] }

export declare function validarFrecuencia(frecuencia: unknown): boolean

/**
 * El plan vivo de una cadena de planes, empezando por `id`: el último
 * "editar de aquí en adelante". `null` si ese id no está en la lista.
 */
export declare function planVivoDeLaCadena(
  planes: Recurrencia[],
  id: string
): Recurrencia | null

/** Valida la regla de repetición contra la frecuencia del plan. */
export declare function validarRepeticion(
  entrada: unknown,
  frecuencia: string
): { ok: boolean; errores: string[]; repeticion: Repeticion | null }

/** La regla de un plan guardado, con los nombres del dominio. */
export declare function repeticionDelPlan(plan: Recurrencia | null): Repeticion

/**
 * `true` si el plan sigue proponiendo fechas al día `hoy`. Un término anterior
 * al ancla es el rango vacío: el plan no propuso nada y no está vigente nunca.
 */
export declare function planVigente(plan: Recurrencia, hoy: FechaISO): boolean

/**
 * El día en que queda cerrado un plan que se termina `hoy`: ayer, o el día
 * anterior al ancla si el plan empieza hoy o más adelante.
 */
export declare function corteAlTerminar(plan: Recurrencia, hoy: FechaISO): FechaISO

/** El cuerpo de `POST /recurrencias`. */
export interface NuevaRecurrencia {
  /** La línea, igual que la de un movimiento. Su fecha es el ancla. */
  input: string
  frecuencia: Frecuencia
  /** Sin esto, la regla sale entera del ancla. */
  repeticion?: Partial<Repeticion> | null
  /** Ancla explícita, si el plan no empieza el día que dice la línea. */
  desde?: FechaISO
  /** Último día en que propone. Sin esto, el plan no termina. */
  hasta?: FechaISO | null
  notas?: string | null
  zona?: string
}

export interface ResultadoDePlan {
  ok: boolean
  errores: string[]
  advertencias: string[]
  /** Con los nombres del dominio; lo traduce a columnas el repositorio. */
  plan: Record<string, unknown> | null
  /** `true` si lo que falló fue leer la línea: la ruta responde 422 y no 400. */
  errorDeLectura: boolean
}

export declare function validarPlanDeRecurrencia(
  entrada: unknown,
  opciones?: { zona?: string; hoy?: Date }
): ResultadoDePlan

/** El cuerpo de `PATCH /recurrencias/:id`: "editar de aquí en adelante". */
export interface CambioDeRecurrencia {
  /** Obligatorio: desde qué fecha vale el cambio. */
  desde: FechaISO
  monto?: number
  item?: string
  categoria?: CategoriaDeMovimiento
  metodo?: Metodo
  notas?: string | null
  frecuencia?: Frecuencia
  /** `null` vuelve la regla a "derivá del ancla". */
  repeticion?: Partial<Repeticion> | null
  hasta?: FechaISO | null
}

export declare function validarCambioDePlan(
  plan: Recurrencia,
  cambio: unknown
): { ok: boolean; errores: string[]; plan: Record<string, unknown> | null; desde: FechaISO | null }

// ── Zonas horarias ─────────────────────────────────────────────────────────

/** Una zona del catálogo, lista para mostrar. */
export interface ZonaDelCatalogo {
  /** El nombre IANA, que es lo que se guarda. */
  zona: string
  /** El nombre para mostrar: "Buenos Aires, Argentina". */
  nombre: string
  /** Minutos adelantados respecto de UTC. */
  minutos: number
  /** "(UTC-03:00)". */
  desplazamiento: string
}

/** Los nombres IANA que se le ofrecen al usuario. */
export declare const ZONAS: readonly string[]

/** Minutos adelantados respecto de UTC, o `null` si el motor no conoce la zona. */
export declare function desplazamientoDeZona(zona: string, instante?: Date): number | null

/** -180 → "(UTC-03:00)". */
export declare function etiquetaDeDesplazamiento(minutos: number): string

/** "America/Argentina/Buenos_Aires" → "Buenos Aires, Argentina". */
export declare function nombreDeZona(zona: string): string

/** El catálogo ordenado de oeste a este, sin las zonas que el motor no conoce. */
export declare function catalogoDeZonas(instante?: Date): ZonaDelCatalogo[]

/** Filtra el catálogo por nombre, nombre IANA o desplazamiento. */
export declare function buscarZonas(texto: string, catalogo: ZonaDelCatalogo[]): ZonaDelCatalogo[]

// ── Contrato de la API ─────────────────────────────────────────────────────

/** Un movimiento como lo devuelve la API. */
export interface Movimiento {
  id: string | number
  monto: number
  monto_formateado: string
  item: string
  categoria: CategoriaDeMovimiento
  /** AAAA-MM-DD: la columna es `date`. */
  fecha: FechaISO
  metodo: Metodo
  /** Detalle libre del usuario. `null` mientras no escribió ninguno. */
  notas?: string | null
  /** Cuándo se editó a mano por última vez. `null` = nunca se editó. */
  editado_en?: string | null
  /**
   * Los campos que el usuario corrigió a mano. Un reclasificar masivo tiene
   * que saltearse los que estén acá, o le pisa la corrección.
   */
  campos_editados?: CampoEditable[]
  /**
   * El plan de recurrencia del que nace el movimiento, si nace de uno. `null`
   * en uno escrito a mano. Lo resuelve la vista `movimientos_con_recurrencia`,
   * así que viaja en la lectura del mes y no en la respuesta de un alta.
   */
  recurrencia_id?: string | null
  /**
   * La cuenta del perfil a la que pertenece el movimiento. La llena la base
   * (trigger `movimientos_asignar_cuenta`), así que la app no la manda al crear.
   * Todavía no hay pantalla de cuentas: viaja porque la API devuelve la fila
   * entera, y está acá para que el día que se use no se declare de nuevo.
   */
  cuenta_id?: string | null
}

/**
 * Toda respuesta de la API trae `ok`. Cuando falla trae `errores`, en plural y
 * en arreglo, porque el parser puede devolver varios juntos; `error` en
 * singular solo aparece en los 401 del middleware de auth.
 */
export interface ApiError {
  ok: false
  errores?: string[]
  error?: string
  datos?: null
}

/** `GET /movimientos` */
export interface MovimientosDelMes {
  ok: true
  cantidad: number
  total: number
  totalFormateado: string
  datos: Movimiento[]
}

/** `POST /movimientos` */
export interface MovimientoCreado {
  ok: true
  datos: MovimientoParseado & { id: string | number }
  /** El plan que se creó junto al movimiento, si el alta pidió recurrencia. */
  recurrenciaId?: string
}

/**
 * Lo que la app manda para que un movimiento sea recurrente: en el cuerpo del
 * alta (`POST /movimientos`, campo `recurrencia`) o en
 * `POST /movimientos/:id/recurrencia`, que es la misma cosa sobre un movimiento
 * que ya existe.
 */
export interface RecurrenciaDeMovimiento {
  frecuencia: Frecuencia
  /** Sin esto, la regla sale entera de la fecha del movimiento. */
  repeticion?: Partial<Repeticion> | null
  /** Último día en que el plan propone. Omitido o `null` = sin fin. */
  hasta?: FechaISO | null
}

/** `PATCH /movimientos/:id` y `DELETE /movimientos/:id` */
export interface MovimientoCambiado {
  ok: true
  errores: []
  /** La fila como quedó, o —en el borrado— como estaba antes de borrarse. */
  datos: Movimiento
}

/** `GET /recurrencias` */
export interface RecurrenciasDelPerfil {
  ok: true
  errores: []
  advertencias: string[]
  datos: Recurrencia[]
}

/** `GET /recurrencias/propuestas` */
export interface PropuestasPendientes {
  ok: true
  errores: []
  advertencias: string[]
  cantidad: number
  datos: PropuestaPendiente[]
}

/**
 * `GET /recurrencias/:id`
 *
 * `datos` es el plan de ese id y `vivo` el que sigue proponiendo de su cadena:
 * un movimiento guarda la versión del plan que lo propuso, que puede estar
 * cerrada por un "editar de aquí en adelante" posterior.
 */
export interface RecurrenciaConCadena {
  ok: true
  errores: []
  datos: Recurrencia
  vivo: Recurrencia
}

/**
 * `POST /recurrencias`, `PATCH /recurrencias/:id`,
 * `POST /recurrencias/:id/terminar` y `POST /movimientos/:id/recurrencia`
 */
export interface RecurrenciaGuardada {
  ok: true
  errores: []
  datos: Recurrencia
}

/**
 * `POST /recurrencias/propuestas/confirmar`
 *
 * Devuelve el movimiento que se creó, no la propuesta: lo que la app tiene que
 * mostrar y sumar es el movimiento.
 */
export interface PropuestaConfirmada {
  ok: true
  errores: []
  datos: Movimiento
}

/** `GET /movimientos/anuales` */
export interface TotalesAnuales {
  ok: true
  anio: number | string
  /** Doce posiciones, de enero a diciembre. */
  totales: number[]
}

/**
 * Un flag del perfil.
 *
 * Son dos campos y no uno: `habilitado` es si el perfil *puede* usar la función
 * (lo decide el plan) y `activo` si *quiere* usarla (lo decide el usuario). Con
 * uno solo, al llegar un plan pago no se distingue "apagado porque lo apagó" de
 * "apagado porque no pagó". La UI muestra la función cuando los dos son true.
 */
export interface FlagDePerfil {
  habilitado: boolean
  activo: boolean
}

/** `GET /perfil/preferencias` y `PATCH /perfil/preferencias` */
export interface Preferencias {
  ok: true
  errores: []
  datos: {
    categorias: FlagDePerfil
    metodos: FlagDePerfil
    recurrencias: FlagDePerfil
    /** Zona IANA elegida. En `null`, se usa la del dispositivo. */
    zona: string | null
  }
}

/**
 * El cuerpo de `PATCH /perfil/preferencias`. Todos los campos son opcionales:
 * se manda solo lo que cambia. `habilitado` no se puede cambiar desde acá.
 */
export interface CambioDePreferencias {
  categoriasActivo?: boolean
  metodosActivo?: boolean
  recurrenciasActivo?: boolean
  zona?: string | null
}

export type ApiResponse<T> = T | ApiError
