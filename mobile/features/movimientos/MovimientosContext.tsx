import { useQuery, useQueryClient } from '@tanstack/react-query';
import React, { createContext, useContext, useEffect, useState, ReactNode, useMemo } from 'react';
import type { Metodo, Movimiento, MovimientosDelMes } from '@saldai/core';
import { METODOS_VALIDOS } from '@saldai/core';
import { consultaDelMes } from './consultaDelMes';

// El contrato de la API vive en @saldai/core, para que mobile y la API no se
// desincronicen. Antes estaba declarado acá a mano y por eso `fecha` y
// `categoria` eran `string` suelto.
export type { Movimiento } from '@saldai/core'

/**
 * Lo que suma un grupo de movimientos del mes. Sirve igual para una categoría
 * y para un método de pago: los dos desgloses son la misma cuenta sobre el
 * mismo mes, cambiando con qué campo se agrupa.
 */
export interface TotalDelGrupo {
  total: number
  cantidad: number
}

export type DatosResponse = MovimientosDelMes

type MovimientosContextType = {
  mes: number;
  anio: number;
  setMes: (mes: number) => void;
  /** El año que se está mirando. Cambiarlo deja el mes donde estaba. */
  setAnio: (anio: number) => void;
  datos: DatosResponse | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  /** Vuelve a pedir el mes que se está mirando (pull to refresh, reintento). */
  fetchMovimientos: () => Promise<void>;
  categorias: [string, TotalDelGrupo][];
  /**
   * El mes sumado por método de pago, en el orden del catálogo de
   * `@saldai/core` y no por monto: son dos filas fijas, y ordenarlas por lo
   * gastado las haría saltar de lugar entre un mes y otro.
   */
  metodos: [Metodo, TotalDelGrupo][];
  totalMes: number;
};

const MovimientosContext = createContext<MovimientosContextType | undefined>(undefined);

/**
 * El mes y el año que se están mirando, y los movimientos de ese mes.
 *
 * Los movimientos los trae react-query: el mes que ya se cargó se muestra al toque
 * al volver a él, en vez de dejar la pantalla en esqueleto mientras se vuelve a
 * pedir lo mismo, y un error de red se reintenta solo (ver `lib/consultas`).
 * El contexto queda con lo que es estado de la app de verdad: qué mes se mira.
 *
 * El año era fijo —el del calendario, sin forma de cambiarlo— y por eso la app
 * no podía mostrar nada de otro año aunque la API y la caché ya estuvieran
 * armadas por año. Lo elige la vista de meses (`aniosDisponibles`).
 */
export function MovimientosProvider({ children }: { children: ReactNode }) {
  const [mes, setMes] = useState(new Date().getMonth() + 1);
  const [anio, setAnio] = useState(new Date().getFullYear());

  const cliente = useQueryClient();
  const consulta = useQuery(consultaDelMes(mes, anio));

  // Cuando el mes que se mira ya llegó, se pide por detrás el anterior, que es
  // a donde se va casi siempre al revisar movimientos: así abrirlo no muestra el
  // esqueleto. Si ya está en caché y fresco, `prefetchQuery` no va a la red.
  // Desde enero el anterior es diciembre del año pasado, que ahora se puede
  // mirar: antes el adelanto se salteaba porque no había cómo llegar ahí.
  const mesListo = consulta.isSuccess;
  useEffect(() => {
    if (!mesListo) return;
    const anterior = mes === 1 ? { mes: 12, anio: anio - 1 } : { mes: mes - 1, anio };
    cliente.prefetchQuery(consultaDelMes(anterior.mes, anterior.anio));
  }, [mesListo, mes, anio, cliente]);

  const datos = consulta.data ?? null;

  // `loading` es solo la primera carga de un mes que nunca se vio: si ya hay
  // datos en caché no se muestra el esqueleto, que es el punto de la caché.
  const loading = consulta.isPending;
  // Un refetch con datos ya en pantalla, que es lo que pide el pull to refresh.
  const refreshing = consulta.isFetching && !consulta.isPending;

  const fetchMovimientos = async () => {
    await consulta.refetch();
  };

  const categorias = useMemo(() => {
    const porCategoria = datos?.datos?.reduce((acc: Record<string, TotalDelGrupo>, g: Movimiento) => {
      const cat = g.categoria || 'Sin categoría';
      if (!acc[cat]) acc[cat] = { total: 0, cantidad: 0 };
      acc[cat].total += g.monto;
      acc[cat].cantidad += 1;
      return acc;
    }, {}) ?? {};

    return Object.entries(porCategoria).sort((a, b) => b[1].total - a[1].total);
  }, [datos]);

  // Solo los métodos que el mes tiene: una fila en $0 para un método que no se
  // usó no dice nada y ocupa el lugar de la que sí.
  const metodos = useMemo(() => {
    const porMetodo = datos?.datos?.reduce((acc: Record<string, TotalDelGrupo>, g: Movimiento) => {
      const metodo = g.metodo;
      if (!metodo) return acc;
      if (!acc[metodo]) acc[metodo] = { total: 0, cantidad: 0 };
      acc[metodo].total += g.monto;
      acc[metodo].cantidad += 1;
      return acc;
    }, {}) ?? {};

    return METODOS_VALIDOS
      .filter((metodo) => porMetodo[metodo])
      .map((metodo) => [metodo, porMetodo[metodo]] as [Metodo, TotalDelGrupo]);
  }, [datos]);

  const totalMes = datos?.total ?? 0;

  return (
    <MovimientosContext.Provider value={{
      mes,
      anio,
      setMes,
      setAnio,
      datos,
      loading,
      refreshing,
      error: consulta.error instanceof Error ? consulta.error.message : null,
      fetchMovimientos,
      categorias,
      metodos,
      totalMes,
    }}>
      {children}
    </MovimientosContext.Provider>
  );
}

export function useMovimientos() {
  const context = useContext(MovimientosContext);
  if (context === undefined) {
    throw new Error('useMovimientos must be used within a MovimientosProvider');
  }
  return context;
}
