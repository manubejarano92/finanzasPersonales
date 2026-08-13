"use client";

import React, { createContext, useContext, useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { useRouter, usePathname } from "next/navigation";
import Sidebar from "@/components/Sidebar"; // IMPORTAMOS EL SIDEBAR AQUÍ

interface GlobalContextType {
  cuentas: any[];
  categorias: any[];
  user: any;
  loadingGlobal: boolean;
  refreshGlobalData: () => Promise<void>;
}

const GlobalContext = createContext<GlobalContextType>({
  cuentas: [],
  categorias: [],
  user: null,
  loadingGlobal: true,
  refreshGlobalData: async () => {},
});

export const GlobalProvider = ({ children }: { children: React.ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();

  const [cuentas, setCuentas] = useState<any[]>([]);
  const [categorias, setCategorias] = useState<any[]>([]);
  const [user, setUser] = useState<any>(null);
  const [loadingGlobal, setLoadingGlobal] = useState(true);

  const fetchData = async () => {
    try {
      const [resCuentas, resCategorias] = await Promise.all([
        supabase.from('cuentas').select('*').order('id'),
        supabase.from('categorias').select('*').order('nombre')
      ]);

      if (resCuentas.data) setCuentas(resCuentas.data);
      if (resCategorias.data) setCategorias(resCategorias.data);
    } catch (error) {
      console.error("Error cargando datos:", error);
    }
  };

  useEffect(() => {
    // 1. Comprobación inicial aislada
    const checkSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      setUser(session?.user || null);

      if (session?.user) {
        await fetchData();
      } else if (window.location.pathname !== '/login') {
        router.push('/login');
      }
      setLoadingGlobal(false);
    };

    checkSession();

    // 2. Escuchamos cambios sin depender de las rutas para no crear bucles
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      setUser(session?.user || null);
      if (session?.user) {
        if (window.location.pathname === '/login') router.push('/');
        await fetchData();
      } else {
        if (window.location.pathname !== '/login') router.push('/login');
      }
    });

    return () => { subscription.unsubscribe(); };
  }, [router]);

  // PANTALLA DE CARGA GLOBAL (Protege la app de pantallazos en blanco)
  if (loadingGlobal) {
    return (
        <div className="w-full h-screen flex flex-col items-center justify-center bg-slate-50 space-y-4">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-slate-500 font-bold animate-pulse">Cargando tu cuenta...</p>
        </div>
    );
  }

  // ESTRUCTURA MAESTRA DE LA APP
  return (
    <GlobalContext.Provider value={{ cuentas, categorias, user, loadingGlobal, refreshGlobalData: fetchData }}>
      {pathname === '/login' ? (
        // SI ESTAMOS EN LOGIN: Renderizamos el login sin nada alrededor
        <div className="w-full h-screen bg-slate-50 overflow-y-auto">
          {children}
        </div>
      ) : (
        // SI ESTAMOS DENTRO DE LA APP: Renderizamos el Sidebar y el contenido
        <div className="flex h-screen overflow-hidden bg-slate-50">
          <aside className="w-64 hidden md:block border-r border-slate-200 bg-white flex-shrink-0">
            <Sidebar />
          </aside>
          <main className="flex-1 overflow-y-auto relative">
            {children}
          </main>
        </div>
      )}
    </GlobalContext.Provider>
  );
};

export const useGlobal = () => useContext(GlobalContext);