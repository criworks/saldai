// Los tests no hablan con la red ni con Supabase: cada uno declara qué
// devuelve la API para el caso que está probando.
jest.mock('./features/categorias/api')
jest.mock('./features/metodos/api')
jest.mock('./features/movimientos/api')
jest.mock('./features/perfil/api')

// `services/supabase` crea el cliente al importarse y pide las variables de
// entorno, que en los tests no existen.
jest.mock('./services/supabase', () => ({ supabase: {} }))

// `react-native-keyboard-controller` tiene código nativo: fuera del celular
// hay que usar el mock que trae la propia librería.
jest.mock('react-native-keyboard-controller', () =>
  require('react-native-keyboard-controller/jest')
)

// Los tests esperan a que una query de react-query resuelva, y el default de
// `waitFor` es un segundo. En el runner de CI, con varios suites repartidos en
// los mismos cores, ese segundo alcanza para casi todos pero no siempre: ya
// falló una vez un `waitFor` que espera a que una fila desaparezca cuando
// llegan las preferencias, y volvió a pasar en verde al re-correr el job sin
// cambiar nada. Un test que depende de con cuánta carga corre el runner no
// prueba nada: lo que se mide es la máquina. Subir la paciencia no afloja
// ninguna aserción —lo que tiene que pasar sigue siendo lo mismo— y un test que
// de verdad falla sigue fallando, solo que tarda más en decirlo.
const { configure } = require('@testing-library/react-native')
configure({ asyncUtilTimeout: 5000 })
