"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

// Definimos qué datos vamos a compartir en toda la app
interface GlobalContextType {
  cuentas: any[];
  categorias: any[];
  loadingGlobal: boolean;
  refreshGlobalData: () => Promise<void>;
}

// Creamos el contexto con valores por defecto
const GlobalContext = createContext<GlobalContextType>({
  cuentas: [],
  categorias: [],
  loadingGlobal: true,
  refreshGlobalData: async () => {},
});

// Este es el componente que envolverá tu aplicación
export const GlobalProvider = ({ children }: { children: React.ReactNode }) => {
  const [cuentas, setCuentas] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [loadingGlobal, setLoadingGlobal] = useState(true);

  const fetchData = async () => {
    setLoadingGlobal(true);
    try {
      // Hacemos ambas peticiones a la vez (en paralelo) para que sea el doble de rápido
      const [resCuentas, resCategorias] = await Promise.all([
        supabase.from('cuentas').select('*').order('id'),
        supabase.from('categorias').select('*').order('nombre')
      ]);

      if (resCuentas.data) setCuentas(resCuentas.data);
      if (resCategorias.data) setCategorias(resCategorias.data);
    } catch (error) {
      console.error("Error cargando datos globales:", error);
    } finally {
      setLoadingGlobal(false);
    }
  };

  // Se ejecuta una sola vez al cargar la web
  useEffect(() => {
    fetchData();
  }, []);

  return (
    <GlobalContext.Provider value={{ cuentas, categorias, loadingGlobal, refreshGlobalData: fetchData }}>
      {children}
    </GlobalContext.Provider>
  );
};

// Hook personalizado para usar el contexto fácilmente
export const useGlobal = () => useContext(GlobalContext);