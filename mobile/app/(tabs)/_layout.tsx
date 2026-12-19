import { Tabs } from 'expo-router';
import { GradientFooter } from '@/features/movimientos';
import { FilterProvider } from '@/features/movimientos';
import { MovimientosProvider } from '@/features/movimientos';

export default function TabLayout() {
  return (
    <FilterProvider>
      <MovimientosProvider>
        <Tabs
          // Hacemos que React Navigation use nuestro componente en lugar de su barra nativa
          tabBar={(props) => <GradientFooter {...props} />}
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
      </MovimientosProvider>
    </FilterProvider>
  )
}
