import { esSoloEmoji, soloElUltimoEmoji } from '../emoji'

test('un emoji simple pasa', () => {
  expect(esSoloEmoji('🏠')).toBe(true)
  expect(esSoloEmoji('☕️')).toBe(true)
  expect(esSoloEmoji('✅')).toBe(true)
})

test('las letras, los números y el vacío no', () => {
  expect(esSoloEmoji('casa')).toBe(false)
  expect(esSoloEmoji('a')).toBe(false)
  expect(esSoloEmoji('7')).toBe(false)
  expect(esSoloEmoji('')).toBe(false)
  expect(esSoloEmoji(' ')).toBe(false)
})

test('un emoji con una letra al lado no pasa', () => {
  expect(esSoloEmoji('🏠a')).toBe(false)
})

test('del texto escrito se queda el último emoji', () => {
  expect(soloElUltimoEmoji('🏠')).toBe('🏠')
  // El teclado de emojis agrega al final, así que el último es el que la
  // persona acaba de tocar: quedarse con el primero dejaba el icono clavado en
  // la primera elección.
  expect(soloElUltimoEmoji('🏠🛒🚌')).toBe('🚌')
})

test('lo que no es emoji se descarta sin dejar nada', () => {
  // El teclado del sistema no se puede limitar a emojis, así que una letra
  // tiene que dejar el campo quieto y no poner un error.
  expect(soloElUltimoEmoji('casa')).toBe('')
  expect(soloElUltimoEmoji('')).toBe('')
  expect(soloElUltimoEmoji('   ')).toBe('')
})

test('el emoji se encuentra aunque venga después de texto', () => {
  expect(soloElUltimoEmoji('casa 🏠')).toBe('🏠')
})

test('un emoji compuesto se toma entero y no una de sus piezas', () => {
  // Tomar solo un code point de 👨‍👩‍👧 deja 👨 o 👧, que son otros emojis.
  expect(soloElUltimoEmoji('👨‍👩‍👧')).toBe('👨‍👩‍👧')
  // El tono de piel modifica al anterior; sin él 👍🏽 quedaría como 👍.
  expect(soloElUltimoEmoji('👍🏽')).toBe('👍🏽')
  // El selector de variación es lo que vuelve emoji a un símbolo de texto.
  expect(soloElUltimoEmoji('☕️')).toBe('☕️')
  // Y el compuesto no se parte al venir seguido de otro.
  expect(soloElUltimoEmoji('👨‍👩‍👧👍🏽')).toBe('👍🏽')
})

test('un modificador suelto no cuenta como emoji', () => {
  // Si contara, el campo se llenaría de un carácter invisible.
  expect(soloElUltimoEmoji('‍')).toBe('')
  expect(soloElUltimoEmoji('️')).toBe('')
})
