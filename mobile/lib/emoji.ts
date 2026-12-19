/**
 * El filtro de emoji del campo del icono de una categoría.
 *
 * La regla vive en `@saldai/core`, porque la API valida lo mismo que la app
 * filtra. Acá queda solo el reexport con tipos: un `.ts` que reexporta es
 * más barato que mantener dos copias de los rangos Unicode, que es lo que
 * había.
 */
export { esSoloEmoji, soloElPrimerEmoji } from '@saldai/core'
