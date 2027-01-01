import type { Metodo } from '@saldai/core';
import React, { createContext, useCallback, useContext, useState, ReactNode } from 'react';

type FilterContextType = {
  /** La categoría por la que está filtrado el listado del mes, o `null`. */
  selectedCategory: string | null;
  setSelectedCategory: (category: string | null) => void;
  /** El método de pago por el que está filtrado el listado del mes, o `null`. */
  selectedMetodo: Metodo | null;
  setSelectedMetodo: (metodo: Metodo | null) => void;
};

const FilterContext = createContext<FilterContextType | undefined>(undefined);

/**
 * El filtro del listado del mes: una categoría o un método de pago.
 *
 * Es lo único que guarda: cuáles son las categorías del mes se deriva de los
 * movimientos del mes, y antes estaba acá como un segundo estado que alguien tenía
 * que llenar. Nadie lo llenaba — `setAvailableCategories` no tenía un solo
 * llamador — así que la condición `length > 0` del footer nunca se cumplía y la
 * fila de filtros no se dibujaba nunca. Un dato derivado guardado aparte es una
 * copia que se desincroniza, y en este caso directamente no se escribió jamás.
 *
 * **Los dos filtros son excluyentes**, y por eso elegir uno suelta el otro acá
 * dentro y no en cada pantalla: el footer tiene una sola fila de burbujas, así
 * que con los dos puestos a la vez quedaría una selección sin burbuja con la
 * que soltarla, y el listado recortado sin forma de volver atrás.
 *
 * Vive arriba del provider de movimientos porque sobrevive al cambio de pantalla: el
 * footer, que es la tab bar, es el que lo prende y lo apaga.
 */
export function FilterProvider({ children }: { children: ReactNode }) {
  const [selectedCategory, setCategory] = useState<string | null>(null);
  const [selectedMetodo, setMetodo] = useState<Metodo | null>(null);

  const setSelectedCategory = useCallback((category: string | null) => {
    setCategory(category);
    if (category !== null) setMetodo(null);
  }, []);

  const setSelectedMetodo = useCallback((metodo: Metodo | null) => {
    setMetodo(metodo);
    if (metodo !== null) setCategory(null);
  }, []);

  return (
    <FilterContext.Provider
      value={{ selectedCategory, setSelectedCategory, selectedMetodo, setSelectedMetodo }}
    >
      {children}
    </FilterContext.Provider>
  );
}

export function useFilter() {
  const context = useContext(FilterContext);
  if (context === undefined) {
    throw new Error('useFilter must be used within a FilterProvider');
  }
  return context;
}
