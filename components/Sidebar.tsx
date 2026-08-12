"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  ArrowLeftRight, 
  PiggyBank, 
  BarChart3, 
  Settings, 
  RefreshCw, 
  Wallet,
  Trophy,
  TrendingUp // <--- Importamos el icono para el logo
} from "lucide-react";

const menuItems = [
  { name: "Inicio", href: "/", icon: LayoutDashboard },
  { name: "Cuentas", href: "/cuentas", icon: Wallet },
  { name: "Transacciones", href: "/transacciones", icon: ArrowLeftRight },
  { name: "Suscripciones", href: "/suscripciones", icon: RefreshCw },
  { name: "Presupuestos", href: "/presupuestos", icon: PiggyBank },
  { name: "Metas", href: "/metas", icon: Trophy },
  { name: "Reportes", href: "/reportes", icon: BarChart3 },
  { name: "Ajustes", href: "/ajustes", icon: Settings },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <div className="flex flex-col h-full bg-white text-slate-700 border-r border-slate-100 font-medium font-sans">
      
      {/* LOGO MODERNO */}
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3 group cursor-default">
            {/* Icono Abstracto con Gradiente y Efecto */}
            <div className="relative w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-700 rounded-[14px] shadow-lg shadow-blue-200/50 flex items-center justify-center overflow-hidden transform transition-transform group-hover:scale-105">
                {/* Destello decorativo en esquina */}
                <div className="absolute top-0 right-0 -mt-2 -mr-2 w-6 h-6 bg-white opacity-20 rounded-full blur-md"></div>
                {/* Icono principal */}
                <TrendingUp size={22} className="text-white relative z-10" strokeWidth={2.5} />
            </div>
            
            <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-800 leading-none">Finanzas</h1>
                <p className="text-[10px] font-bold text-blue-500 uppercase tracking-widest mt-1">Control Total</p>
            </div>
        </div>
      </div>

      {/* MENÚ */}
      <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-3.5 py-3 rounded-2xl transition-all duration-200 text-sm group relative ${
                isActive
                  ? "bg-blue-600 text-white shadow-md shadow-blue-200/50 font-bold"
                  : "text-slate-500 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              <Icon
                size={20}
                className={`transition-colors ${
                  isActive ? "text-white" : "text-slate-400 group-hover:text-blue-600"
                }`}
                strokeWidth={isActive ? 2.5 : 2}
              />
              <span className="tracking-wide">{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* USUARIO */}
      <div className="p-4 border-t border-slate-50 mb-2">
        <div className="p-3 rounded-3xl bg-slate-50/80 border border-slate-100 flex items-center gap-3 hover:bg-white hover:shadow-lg hover:shadow-slate-100 transition-all cursor-pointer group">
            <div className="w-10 h-10 rounded-full bg-white border-2 border-white shadow-sm flex items-center justify-center text-slate-600 font-bold text-sm group-hover:text-blue-600 group-hover:border-blue-200 transition-colors relative overflow-hidden">
                <div className="absolute inset-0 bg-blue-50 opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <span className="relative z-10">UD</span>
            </div>
            <div className="overflow-hidden">
                <p className="text-xs font-bold text-slate-700 truncate group-hover:text-blue-700 transition-colors">Usuario Demo</p>
                <p className="text-[10px] text-slate-400 truncate font-medium">usuario@demo.com</p>
            </div>
        </div>
      </div>

    </div>
  );
}