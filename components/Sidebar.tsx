"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ArrowLeftRight, RefreshCw, PiggyBank, BarChart3, Settings } from "lucide-react";

export default function Sidebar() {
  const pathname = usePathname();

  // Definimos las rutas y sus iconos
  const menuItems = [
    { name: "Inicio", href: "/", icon: LayoutDashboard },
    { name: "Transacciones", href: "/transacciones", icon: ArrowLeftRight },
    { name: "Suscripciones", href: "/suscripciones", icon: RefreshCw },
    { name: "Presupuesto", href: "/presupuesto", icon: PiggyBank },
    { name: "Reportes", href: "/reportes", icon: BarChart3 },
    { name: "Ajustes", href: "/ajustes", icon: Settings }, 
  ];

  return (
    <div className="w-64 bg-white h-screen fixed left-0 top-0 border-r border-slate-200 p-6 flex flex-col">
      
      {/* LOGO */}
      <div className="flex items-center gap-3 mb-10 px-2">
        <div className="bg-blue-600 p-2 rounded-xl">
          <span className="text-white font-bold text-xl">F</span>
        </div>
        <h1 className="text-xl font-bold text-slate-800">Finanzas</h1>
      </div>

      {/* MENÚ DE NAVEGACIÓN */}
      <nav className="space-y-2 flex-1">
        {menuItems.map((item) => {
          const isActive = pathname === item.href;
          const Icon = item.icon;

          return (
            <Link 
              key={item.href} 
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
                isActive 
                  ? "bg-blue-50 text-blue-600 font-bold shadow-sm" // Activo
                  : "text-slate-500 hover:bg-slate-50 hover:text-slate-900" // Inactivo
              }`}
            >
              <Icon size={20} className={isActive ? "text-blue-600" : "text-slate-400 group-hover:text-slate-600"} />
              <span>{item.name}</span>
            </Link>
          );
        })}
      </nav>

      {/* USUARIO (Footer del menú) */}
      <div className="mt-auto border-t border-slate-100 pt-6 px-2 flex items-center gap-3">
        <div className="w-10 h-10 bg-slate-200 rounded-full flex-shrink-0"></div>
        <div className="overflow-hidden">
            <p className="text-sm font-bold text-slate-700 truncate">Usuario</p>
            <p className="text-xs text-slate-400 truncate">usuario@email.com</p>
        </div>
      </div>

    </div>
  );
}