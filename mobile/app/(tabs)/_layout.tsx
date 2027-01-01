import { Tabs } from 'expo-router';
import { HistorialDeRutas } from '@/features/navegacion';
import { GradientFooter } from '@/features/movimientos';
import { FilterProvider } from '@/features/movimientos';
import { MovimientosProvider } from '@/features/movimientos';

export default function TabLayout() {
  return (
    <FilterProvider>
      <MovimientosProvider>
        {/*
          Envuelve al navegador y al footer: los dos tienen que poder volver a
          la ruta anterior, y el footer es parte de este árbol.
        */}
        <HistorialDeRutas>
        <Tabs
          // Hacemos que React Navigation use nuestro componente en lugar de su barra nativa
          tabBar={(props) => <GradientFooter {...props} />}
          /*
            Volver es volver a la pantalla anterior, sea cual sea. El default de
            React Navigation para un tab navigator es `firstRoute`: `goBack()`
            salta a la primera pestaña, así que al eliminar una recurrencia
            —o al salir de cualquier pantalla a la que se entró desde otra que
            no es la primera— la app devolvía al listado del mes en vez de a
            donde se había entrado. Vale para la flecha del footer, para el
            botón atrás de Android y para cada `router.back()` de las pantallas.
          */
          backBehavior="history"
          screenOptions={{
            headerShown: false,
            // Al usar un Custom Tab Bar con posición absoluta (transparente),
            // a veces es útil asegurarse de que el fondo subyacente de la página
            // ocupe el espacio sin ser empujado.
          }}
        >
          <Tabs.Screen name="index" />
          <Tabs.Screen name="meses" options={{ href: null }} />
          <Tabs.Screen name="categorias" />
          <Tabs.Screen name="por-categoria" options={{ href: null }} />
          <Tabs.Screen name="por-metodo" options={{ href: null }} />
          <Tabs.Screen name="configuraciones" />
          <Tabs.Screen name="captura" />
          <Tabs.Screen name="cuenta" options={{ href: null }} />
          <Tabs.Screen name="zona-horaria" options={{ href: null }} />
          <Tabs.Screen name="capacidades" options={{ href: null }} />
          {/*
            La página de cada capacidad. No son pestañas: se entra desde su
            fila en Capacidades. `categorias` a secas ya es la pestaña del
            footer, que es otra cosa, de ahí el prefijo.
          */}
          <Tabs.Screen name="capacidad-categorias" options={{ href: null }} />
          <Tabs.Screen name="capacidad-metodos" options={{ href: null }} />
          <Tabs.Screen name="recurrencias" options={{ href: null }} />
          {/*
            La vista de un movimiento no es una pestaña: se entra tocando una
            fila del mes, con su id o con la propuesta en los parámetros.
          */}
          <Tabs.Screen name="movimiento" options={{ href: null }} />
          <Tabs.Screen name="recurrencia" options={{ href: null }} />
        </Tabs>
        </HistorialDeRutas>
      </MovimientosProvider>
    </FilterProvider>
  )
}
