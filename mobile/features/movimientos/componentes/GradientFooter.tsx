import { ArrowLeft, BellSimple, CardsThree, FadersHorizontal, Nut, Plus, Check, Trash } from 'phosphor-react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useEffect, useMemo } from 'react';
import { LayoutChangeEvent, Pressable, ScrollView, Text, View, DeviceEventEmitter } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useReanimatedKeyboardAnimation } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NOMBRES_METODOS, SIN_CATEGORIA } from '@saldai/core';
import { colors, spacing, withAlpha } from '@/constants/theme';
import { emojiDeCategoria, useCategorias } from '@/features/categorias';
import { useVolver } from '@/features/navegacion';
import { usePreferencias } from '@/features/perfil';
import { useFilter } from '../FilterContext';
import { useMovimientos } from '../MovimientosContext';
import { ACCION_DESCARTAR, ACCION_GUARDAR } from '../accionesDeLaBarra';

export function GradientFooter(props: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const safePaddingBottom = 24 + insets.bottom;

  const { mes, setMes, categorias, metodos } = useMovimientos();
  const { categoriasVisibles, metodosVisibles } = usePreferencias();
  const { categorias: categoriasPropias } = useCategorias();
  const { selectedCategory, setSelectedCategory, selectedMetodo, setSelectedMetodo } = useFilter();
  const volver = useVolver();

  // Las categorías que de verdad tiene el mes, y **no por monto**: ordenadas por
  // lo gastado, las burbujas se reacomodan debajo del dedo cada vez que entra un
  // movimiento. El orden es el de la lista del usuario; atrás van, alfabéticas,
  // las que el mes tiene y su lista no: las del catálogo viejo, que ya no se
  // ofrece pero sigue guardado en los movimientos de antes, y las que él borró
  // después de usarlas. "Sin categoría" va al final porque no es una categoría
  // sino lo que queda cuando no hay ninguna.
  const categoriasDelMes = useMemo(() => {
    const delMes = categorias.map(([nombre]) => nombre);
    const suyas = categoriasPropias
      .map((c) => c.nombre)
      .filter((nombre) => delMes.includes(nombre));
    const resto = delMes
      .filter((nombre) => nombre !== SIN_CATEGORIA && !suyas.includes(nombre))
      .sort((a, b) => a.localeCompare(b));
    const sinCategoria = delMes.includes(SIN_CATEGORIA) ? [SIN_CATEGORIA] : [];
    return [...suyas, ...resto, ...sinCategoria];
  }, [categorias, categoriasPropias]);

  // Al cambiar de mes el filtro se suelta: una categoría que el mes nuevo no
  // tiene dejaría el listado vacío, y la burbuja para soltarlo tampoco estaría.
  useEffect(() => {
    setSelectedCategory(null);
    setSelectedMetodo(null);
  }, [mes, setSelectedCategory, setSelectedMetodo]);

  // El footer no se desmonta cuando sube el teclado: se va animado contra la
  // misma curva del sistema que mueve el form en captura. Un `return null`
  // no puede animar su salida, y ahí estaba el salto que se veía.
  const { progress } = useReanimatedKeyboardAnimation();
  const alto = useSharedValue(0);
  const medirAlto = (e: LayoutChangeEvent) => {
    alto.value = e.nativeEvent.layout.height;
  };
  const estiloSalida = useAnimatedStyle(() => ({
    transform: [{ translateY: progress.value * alto.value }],
    opacity: 1 - progress.value,
  }));
  const currentCalendarMonth = new Date().getMonth() + 1;

  const routeName = props.state.routeNames[props.state.index];
  const isListaActive = routeName === 'index';
  const isMesesViewActive = routeName === 'meses';
  const isPorCategoriaActive = routeName === 'por-categoria';
  const isPorMetodoActive = routeName === 'por-metodo';
  /*
    Los dos desgloses del mes: el mismo mes sumado por categoría o por método
    de pago. El footer los trata igual, y la fila de arriba deja pasar de uno
    al otro.
  */
  const esDesglose = isPorCategoriaActive || isPorMetodoActive;
  // Las cuatro son la misma sección: el mes que se está mirando. El footer les
  // deja el icono encendido y el degradado.
  const isMovimientosActive = isListaActive || isMesesViewActive || esDesglose;
  const isCapturaActive = routeName === 'captura';
  const isConfiguracionesActive = routeName === 'configuraciones';
  const isCuentaActive = routeName === 'cuenta';
  // Las pantallas a las que solo se entra desde configuraciones: el footer les
  // cambia los tres iconos por una flecha de volver, porque desde ahí la única
  // navegación que tiene sentido es salir.
  const esPantallaDeAjuste = routeName === 'zona-horaria' || routeName === 'capacidades';
  /*
    La página de una capacidad. También lleva flecha, pero la suya **vuelve a
    donde se entró** y no a configuraciones: a Categorías se llega desde
    Capacidades y también desde el `+` del selector de la captura, y en ese
    segundo caso hay un movimiento a medias esperando. Mandarlo a
    configuraciones lo perdería.
  */
  const esPaginaDeCapacidad =
    routeName === 'capacidad-categorias' || routeName === 'capacidad-metodos';
  /*
    La vista de un movimiento o de un plan: la barra cambia de significado
    entera. A la
    izquierda, volver sin guardar; a la derecha, descartar y aceptar. Qué hacen
    esos dos lo decide la pantalla según el estado del movimiento —confirmar u
    omitir una propuesta, guardar o eliminar uno ya registrado—, así que de acá
    sale un evento y no una acción: el footer no sabe qué movimiento se está
    mirando, y pasarle un callback por la navegación lo ataría a la pantalla.
  */
  const esMovimiento = routeName === 'movimiento' || routeName === 'recurrencia';
  const isEnCursoActive = routeName === 'index' && mes === currentCalendarMonth;

  const handleCategoryPress = (category: string) => {
    if (selectedCategory === category) {
      setSelectedCategory(null);
    } else {
      setSelectedCategory(category);
    }
  };

  /*
    Los desgloses a los que se puede entrar, en el orden en que van los chips.
    Es una lista y no dos banderas porque con una sola función prendida el chip
    que queda tiene que ser el que abre el icono: con `por-categoria` fijo como
    destino, el usuario que solo tiene métodos caía en una pantalla que le
    decía que las categorías están apagadas.
  */
  const desgloses = [
    ...(categoriasVisibles ? [{ ruta: 'por-categoria', titulo: 'Categorías', activo: isPorCategoriaActive }] : []),
    ...(metodosVisibles ? [{ ruta: 'por-metodo', titulo: 'Métodos', activo: isPorMetodoActive }] : []),
  ];

  /*
    El icono de controles entra y sale de los desgloses: desde el listado abre
    el primero que esté disponible, y desde un desglose vuelve al listado. Es
    el lugar donde antes estaba el chip "Categorías", que dejó de alcanzar
    cuando los desgloses pasaron a ser dos: los dos nombres van en su propia
    fila, y acá queda el interruptor.
  */
  const alternarDesglose = () => {
    if (esDesglose) {
      props.navigation.navigate('index');
      return;
    }
    if (desgloses.length > 0) props.navigation.navigate(desgloses[0].ruta);
  };

  // El gradiente (fade) solo es necesario si estamos en la vista principal (index)
  // ya que es la única que tiene scroll largo con items que necesitan el efecto fade-out
  // y que tiene filas extras (categorías, filtro "En curso").
  const hasSubmenus = isMovimientosActive;

  const content = (
    <View className="flex-col gap-sm px-xl">
      {/*
        La fila de arriba. En el listado son las burbujas con las que se filtra,
        y en un desglose son los dos nombres para pasar de uno al otro: nunca
        las dos cosas a la vez, así el footer mide lo mismo en las tres vistas
        y las listas reservan abajo un solo número.
      */}
      {/* Burbujas de categoría: filtran el listado, así que van solo sobre el
          listado. En el desglose cada fila ya es una categoría, y en la lista
          de meses no hay nada que filtrar. */}
      {categoriasVisibles && isListaActive && !(metodosVisibles && selectedMetodo) && categoriasDelMes.length > 0 && (
        <View className="mb-lg -mx-xl">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', paddingHorizontal: 24, gap: 12 }}
          >
            {categoriasDelMes.map((category) => {
              const emoji = emojiDeCategoria(category, categoriasPropias);
              const isBgActive = selectedCategory === null || selectedCategory === category;
              const bgClass = isBgActive ? 'bg-secondary' : 'bg-transparent';

              return (
                <Pressable
                  key={category}
                  // Un emoji solo no se lee: el nombre de la categoría va en la
                  // etiqueta, y el estado dice si está filtrando por ella.
                  accessibilityRole="button"
                  accessibilityLabel={category}
                  accessibilityState={{ selected: selectedCategory === category }}
                  testID={`filtro-${category}`}
                  onPress={() => handleCategoryPress(category)}
                  className={`${bgClass} rounded-full w-xxl h-xxl items-center justify-center active:opacity-80`}
                >
                  <Text className="text-body">{emoji}</Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/*
        Las burbujas de método, y **solo mientras el filtro está puesto**. Al
        método se llega desde su desglose, no desde acá: lo que hace falta en
        el listado es poder soltarlo, y sin la burbuja el mes quedaba recortado
        sin nada que tocar para volver atrás. Ocupan el lugar de las de
        categoría porque los dos filtros son excluyentes.
      */}
      {metodosVisibles && isListaActive && !!selectedMetodo && (
        <View className="mb-lg -mx-xl">
          <View className="flex-row justify-center items-center gap-sm px-xl">
            {metodos.map(([metodo]) => (
              <Pressable
                key={metodo}
                accessibilityRole="button"
                accessibilityLabel={NOMBRES_METODOS[metodo]}
                accessibilityState={{ selected: selectedMetodo === metodo }}
                testID={`filtro-metodo-${metodo}`}
                onPress={() => setSelectedMetodo(selectedMetodo === metodo ? null : metodo)}
                className={`${selectedMetodo === metodo ? 'bg-secondary' : 'bg-transparent'} rounded-full w-xxl h-xxl items-center justify-center active:opacity-80`}
              >
                <Text className="text-muted-foreground text-detail font-medium">{metodo}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Los dos desgloses, en el desglose: el activo marcado, el otro a un toque. */}
      {esDesglose && desgloses.length > 0 && (
        <View className="flex-row justify-center items-center w-full mb-lg gap-sm">
          {desgloses.map(({ ruta, titulo, activo }) => (
            <Pressable
              key={ruta}
              accessibilityRole="button"
              accessibilityState={{ selected: activo }}
              testID={`chip-${ruta}`}
              className={`rounded-full px-md py-sm active:opacity-80 ${activo ? 'bg-secondary' : 'bg-transparent'}`}
              onPress={() => props.navigation.navigate(ruta)}
            >
              <Text className={`${activo ? 'text-foreground' : 'text-muted-foreground'} text-detail font-normal leading-[14px]`}>
                {titulo}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Filters Row (Centrado) */}
      {!isConfiguracionesActive && !isCapturaActive && !isCuentaActive && !esPantallaDeAjuste && !esPaginaDeCapacidad && !esMovimiento && (
        <View className="flex-row justify-center items-center w-full mb-sm gap-sm">
          <Pressable
            className={`rounded-full px-md py-sm active:opacity-80 ${isEnCursoActive ? 'bg-secondary' : 'bg-transparent'}`}
            onPress={() => {
              setMes(currentCalendarMonth);
              props.navigation.navigate('index');
            }}
          >
            <Text className={`${isEnCursoActive ? 'text-foreground' : 'text-muted-foreground'} text-detail font-normal leading-[14px]`}>
              En curso
            </Text>
          </Pressable>

          {/*
            El interruptor de los desgloses. No va en la lista de meses: ahí el
            desglose sería de un mes que no se está mirando.
          */}
          {!isMesesViewActive && desgloses.length > 0 && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={esDesglose ? 'Volver al listado del mes' : 'Ver el mes desglosado'}
              accessibilityState={{ selected: esDesglose }}
              testID="chip-desglose"
              className={`w-xxl h-xxl rounded-full items-center justify-center active:opacity-80 ${esDesglose ? 'bg-secondary' : 'bg-transparent'}`}
              onPress={alternarDesglose}
            >
              {/*
                El color va por prop y no por `className`, igual que la flecha
                de volver: un icono `regular` de phosphor es un trazo con
                `fill="none"`, así que la clase del texto no lo pinta.
              */}
              <FadersHorizontal
                size={24}
                color={esDesglose ? colors.text : colors.textMuted}
                weight="bold"
              />
            </Pressable>
          )}
        </View>
      )}

      {/* Main Nav & FAB Row */}
      <View className="flex-row justify-between items-center w-full">
        
        {/* Nav Group (Izquierda) */}
        {esPantallaDeAjuste || esPaginaDeCapacidad || esMovimiento ? (
          <Pressable
            className="w-4xl h-4xl items-center justify-center rounded-full active:opacity-80"
            accessibilityRole="button"
            accessibilityLabel={
              esMovimiento
                ? 'Volver sin guardar'
                : esPaginaDeCapacidad
                  ? 'Volver'
                  : 'Volver a configuraciones'
            }
            onPress={() =>
              // `volver()` y no `goBack()`: en un navegador de tabs el atrás
              // es la primera pestaña, no la pantalla de la que se entró.
              esMovimiento || esPaginaDeCapacidad
                ? volver()
                : props.navigation.navigate('configuraciones')
            }
          >
            {/*
              El color va por prop y no por `className` como los otros iconos
              del footer: los demás son `weight="fill"` y NativeWind les llega
              por el color del texto, pero un icono `regular` de phosphor es un
              trazo con `fill="none"`, así que la clase no lo pinta y la flecha
              salía negra sobre el fondo oscuro. Con `bold` además pesa lo mismo
              que los iconos rellenos de al lado.
            */}
            <ArrowLeft size={24} color={colors.textMuted} weight="bold" />
          </Pressable>
        ) : (
        <View className="flex-row items-center gap-sm">
          
          {/* Bell (Idle only for now) */}
          <Pressable className="w-4xl h-4xl items-center justify-center rounded-full active:opacity-80">
            <BellSimple size={24} className="text-muted-foreground" weight="fill" />
          </Pressable>

          {/* Configuraciones Item */}
          <Pressable
            className={`w-4xl h-4xl items-center justify-center rounded-full active:opacity-80 ${isConfiguracionesActive ? 'bg-secondary' : ''}`}
            onPress={() => props.navigation.navigate('configuraciones')}
          >
            <Nut size={24} className={isConfiguracionesActive ? "text-foreground" : "text-muted-foreground"} weight="fill" />
          </Pressable>

          {/* Movimientos Item */}
          <Pressable
            className={`w-4xl h-4xl items-center justify-center rounded-full active:opacity-80 ${isMovimientosActive ? 'bg-secondary' : ''}`}
            onPress={() => props.navigation.navigate('index')}
          >
            <CardsThree size={24} className={isMovimientosActive ? "text-foreground" : "text-muted-foreground"} weight="fill" />
          </Pressable>

        </View>
        )}

        {/*
          FAB Item (Derecha). No va en una pantalla de ajuste: ahí la única
          acción es volver, y un `+` que salta a la captura deja a medias lo
          que el usuario estaba configurando.
        */}
        {esMovimiento ? (
          <View className="flex-row items-center gap-sm">
            <Pressable
              className="w-4xl h-4xl bg-secondary rounded-full items-center justify-center active:opacity-80"
              accessibilityRole="button"
              accessibilityLabel="Descartar este movimiento"
              testID="descartar-movimiento"
              onPress={() => DeviceEventEmitter.emit(ACCION_DESCARTAR)}
            >
              <Trash size={24} color={colors.errorStrong} />
            </Pressable>

            <Pressable
              className="bg-primary rounded-full items-center justify-center active:opacity-80 px-8 py-3"
              accessibilityRole="button"
              accessibilityLabel="Guardar este movimiento"
              testID="guardar-movimiento"
              onPress={() => DeviceEventEmitter.emit(ACCION_GUARDAR)}
            >
              <Check size={24} className="text-primary-foreground" weight="bold" />
            </Pressable>
          </View>
        ) : esPantallaDeAjuste || esPaginaDeCapacidad ? null : isCapturaActive ? (
          <Pressable
            className="bg-primary rounded-full items-center justify-center active:opacity-80 px-8 py-3"
            onPress={() => DeviceEventEmitter.emit('submitCaptura')}
          >
            <Check size={24} className="text-primary-foreground" weight="bold" />
          </Pressable>
        ) : (
          <Pressable
            className="w-4xl h-4xl bg-primary rounded-full items-center justify-center active:opacity-80"
            onPress={() => props.navigation.navigate('captura')}
          >
            <Plus size={24} className="text-primary-foreground" weight="bold" />
          </Pressable>
        )}
        
      </View>
    </View>
  );

  return (
    <Animated.View
      onLayout={medirAlto}
      style={estiloSalida}
      className="absolute bottom-0 left-0 right-0 pointer-events-box-none"
    >
      {hasSubmenus ? (
        <LinearGradient
          // El fondo de la app, de transparente a opaco, para que el footer
          // se funda con la pantalla en vez de cortarla. El fade es una
          // fracción del alto y no una medida fija: así baja junto con el
          // footer en vez de quedar un corte duro arriba de las burbujas.
          colors={[withAlpha(colors.bg, 0), withAlpha(colors.bg, 0.9), colors.bg, colors.bg]}
          locations={[0, 0.25, 0.55, 1]}
          className="justify-end w-full"
          style={{
            // El footer tapa el contenido en vez de empujarlo, así que cada
            // píxel de más acá arriba es un movimiento que queda debajo del
            // degradado y no se puede tocar. Alcanza con separar las burbujas
            // del borde.
            paddingTop: spacing.lg,
            paddingBottom: safePaddingBottom
          }}
        >
          {content}
        </LinearGradient>
      ) : (
        <View 
          className="justify-end w-full bg-background"
          style={{
            paddingTop: 24, // Padding estándar sólido superior
            paddingBottom: safePaddingBottom
          }}
        >
          {content}
        </View>
      )}
    </Animated.View>
  );
}
