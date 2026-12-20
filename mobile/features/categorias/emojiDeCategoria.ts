import type { CategoriaPropia } from '@saldai/core';
import { categoryEmoji } from '@/constants/theme';

/**
 * El icono con el que se dibuja una categoría, venga de donde venga.
 *
 * Las del usuario traen el suyo. Las del catálogo viejo, que ya no se ofrecen
 * pero siguen guardadas en los movimientos de antes, lo sacan del mapa de
 * `@saldai/ui`, que es donde vive su color y su emoji.
 *
 * Está en una función y no repetido en cada pantalla porque lo necesitan tres:
 * el selector de la captura, las burbujas del filtro del mes y la fila del
 * listado. Con la búsqueda escrita a mano en cada una, una categoría del
 * usuario se dibujaba con el 💸 del comodín en las que faltara.
 */
export function emojiDeCategoria(
  categoria: string,
  categoriasPropias: readonly CategoriaPropia[],
): string {
  const propia = categoriasPropias.find((c) => c.nombre === categoria);
  return propia ? propia.emoji : categoryEmoji(categoria);
}
