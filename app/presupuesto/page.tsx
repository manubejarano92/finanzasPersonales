"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; 
import * as LucideIcons from "lucide-react"; 
import { PieChart, Wallet, Pencil, CheckCircle, X, Loader2, Zap, Target } from "lucide-react";

export default function Presupuestos() {
  
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalMensual, setTotalMensual] = useState(0);
  
  // Estado para editar límites
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [newLimit, setNewLimit] = useState("");
  const [savingLimit, setSavingLimit] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      const date = new Date();
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString();

      const [catsRes, budgetsRes, txRes] = await Promise.all([
        supabase.from('categorias').select('*').order('nombre'),
        supabase.from('presupuestos').select('*'),
        supabase.from('transacciones')
          .select('monto, categoria, tipo')
          .gte('fecha', firstDay)
          .lte('fecha', lastDay)
      ]);

      const categorias = catsRes.data || [];
      const limites = budgetsRes.data || [];
      const transacciones = txRes.data || [];

      const budgetMap = new Map();
      let sumaTotal = 0;

      categorias.forEach(cat => {
        budgetMap.set(cat.nombre, {
           nombre: cat.nombre,
           icon: cat.icono,
           color: cat.color || "slate",
           gasto_actual: 0,
           limite: 0,
           id_presupuesto: null
        });
      });

      transacciones.forEach(tx => {
          const tipo = tx.tipo ? tx.tipo.toLowerCase().trim() : 'gasto';
          if (tipo === 'gasto') {
              const catName = tx.categoria || "General";
              if (!budgetMap.has(catName)) {
                  budgetMap.set(catName, { 
                      nombre: catName, icon: "HelpCircle", color: "slate", 
                      gasto_actual: 0, limite: 0, id_presupuesto: null 
                  });
              }
              const current = budgetMap.get(catName);
              const monto = Math.abs(Number(tx.monto));
              current.gasto_actual += monto;
              sumaTotal += monto;
          }
      });

      setTotalMensual(sumaTotal);

      limites.forEach(lim => {
          if (budgetMap.has(lim.categoria)) {
              const current = budgetMap.get(lim.categoria);
              current.limite = Number(lim.monto_max);
              current.id_presupuesto = lim.id;
          }
      });

      const finalArray = Array.from(budgetMap.values())
        .filter(item => item.gasto_actual >= 0.01)
        .sort((a, b) => b.gasto_actual - a.gasto_actual);

      setData(finalArray);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const handleSaveLimit = async (categoryName: string, idPresupuesto: number | null) => {
      setSavingLimit(true);
      try {
          const monto = newLimit === "" ? 0 : parseFloat(newLimit);
          if (idPresupuesto) {
              if (monto <= 0) await supabase.from('presupuestos').delete().eq('id', idPresupuesto);
              else await supabase.from('presupuestos').update({ monto_max: monto }).eq('id', idPresupuesto);
          } else {
              if (monto > 0) await supabase.from('presupuestos').insert([{ categoria: categoryName, monto_max: monto }]);
          }
          setEditingCategory(null);
          fetchData(); 
      } catch (error) { alert("Error al guardar"); } finally { setSavingLimit(false); }
  };

  const startEditing = (item: any) => {
      setEditingCategory(item.nombre);
      setNewLimit(item.limite > 0 ? item.limite.toString() : "");
  };

  // --- TEMAS (Igual que en Subs pero para categorías) ---
  const getTheme = (colorName: string) => {
      const color = colorName ? colorName.toLowerCase() : "slate";
      const themes: any = {
        blue: { bg: "bg-blue-50", text: "text-blue-600", bar: "bg-blue-500" },
        green: { bg: "bg-emerald-50", text: "text-emerald-600", bar: "bg-emerald-500" },
        red: { bg: "bg-red-50", text: "text-red-600", bar: "bg-red-500" },
        orange: { bg: "bg-orange-50", text: "text-orange-600", bar: "bg-orange-500" },
        purple: { bg: "bg-purple-50", text: "text-purple-600", bar: "bg-purple-500" },
        slate: { bg: "bg-slate-50", text: "text-slate-600", bar: "bg-slate-500" },
        gray: { bg: "bg-gray-50", text: "text-gray-600", bar: "bg-gray-500" },
        yellow: { bg: "bg-yellow-50", text: "text-yellow-600", bar: "bg-yellow-500" },
        pink: { bg: "bg-pink-50", text: "text-pink-600", bar: "bg-pink-500" },
        indigo: { bg: "bg-indigo-50", text: "text-indigo-600", bar: "bg-indigo-500" },
        cyan: { bg: "bg-cyan-50", text: "text-cyan-600", bar: "bg-cyan-500" },
        teal: { bg: "bg-teal-50", text: "text-teal-600", bar: "bg-teal-500" },
        amber: { bg: "bg-amber-50", text: "text-amber-600", bar: "bg-amber-500" },
      };
      return themes[color] || themes.slate;
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
      
      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Presupuestos</h1>
          <p className="text-slate-500">Distribución de gastos este mes.</p>
        </div>
      </div>

      {/* KPI GIGANTE (ESTILO SUSCRIPCIONES) */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 p-8 rounded-3xl shadow-lg shadow-blue-200 text-white flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-5 rounded-full -mr-16 -mt-16 blur-3xl"></div>
          
          <div className="relative z-10">
              <p className="text-blue-100 font-bold uppercase text-xs tracking-widest mb-2">Total Gastado (Mes Actual)</p>
              <h2 className="text-6xl font-extrabold tracking-tight flex items-baseline gap-2">
                {totalMensual.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 
                <span className="text-3xl text-blue-200 font-medium">€</span>
              </h2>
          </div>
          <div className="text-right hidden md:block relative z-10 bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-xs text-blue-100 uppercase tracking-wider mb-1">Estado</p>
              <p className="text-2xl font-bold flex items-center gap-2">
                 <Target size={24} /> Análisis Activo
              </p>
          </div>
      </div>

      {/* GRID DE TARJETAS (ESTILO SUSCRIPCIONES) */}
      {data.length === 0 && !loading ? (
         <div className="flex flex-col items-center justify-center py-20 text-slate-400">
             <PieChart size={48} className="mb-4 opacity-20" />
             <p className="font-medium">Sin gastos registrados este mes.</p>
         </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-10">
            {loading ? (
               <div className="col-span-full py-20 flex justify-center text-slate-400">
                   <Loader2 className="animate-spin" size={32} />
               </div>
            ) : data.map((item) => {
                const theme = getTheme(item.color);
                // @ts-ignore
                const IconComponent = LucideIcons[item.icon] || Zap;
                
                // Cálculos
                const percentOfTotal = totalMensual > 0 ? (item.gasto_actual / totalMensual) * 100 : 0;
                const isEditing = editingCategory === item.nombre;
  
                return (
                    <div key={item.nombre} className="group relative bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between transition-all hover:shadow-xl hover:-translate-y-1">
                        
                        {/* ACCIONES FLOTANTES (Solo Hover) */}
                        <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-white/90 p-1 rounded-lg shadow-sm border border-slate-100">
                            {isEditing ? (
                                <>
                                    <input 
                                        autoFocus
                                        type="number" 
                                        className="w-20 px-2 py-1 bg-slate-50 border border-slate-200 rounded text-right text-sm outline-none"
                                        placeholder="Límite"
                                        value={newLimit}
                                        onChange={(e) => setNewLimit(e.target.value)}
                                        onKeyDown={(e) => {if(e.key === 'Enter') handleSaveLimit(item.nombre, item.id_presupuesto)}}
                                    />
                                    <button onClick={() => handleSaveLimit(item.nombre, item.id_presupuesto)} className="p-1.5 bg-blue-50 text-blue-600 rounded hover:bg-blue-100"><CheckCircle size={14}/></button>
                                    <button onClick={() => setEditingCategory(null)} className="p-1.5 bg-slate-50 text-slate-400 rounded hover:bg-slate-100"><X size={14}/></button>
                                </>
                            ) : (
                                <button onClick={() => startEditing(item)} className="p-1.5 hover:bg-slate-50 rounded-md text-slate-400 hover:text-blue-600" title="Editar Límite">
                                    <Pencil size={16} />
                                </button>
                            )}
                        </div>

                        {/* CABECERA (ICONO + PRECIO) */}
                        <div className="flex items-start justify-between mb-4 gap-3">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center text-2xl shadow-sm ${theme.bg} ${theme.text}`}>
                                <IconComponent size={28} />
                            </div>
                            <div className="text-right flex-1 truncate pl-2">
                                <p className="text-2xl font-extrabold text-slate-800 truncate">
                                    {item.gasto_actual.toFixed(0)}<span className="text-sm font-medium ml-0.5">€</span>
                                </p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">
                                    {percentOfTotal.toFixed(1)}% del Total
                                </p>
                            </div>
                        </div>

                        {/* CUERPO Y BARRA */}
                        <div>
                            <h3 className="font-bold text-lg text-slate-800 leading-tight mb-1 truncate pr-8">{item.nombre}</h3>
                            
                            {/* Información de límite (Estilo "Equivale a..." de subs) */}
                            <p className="text-xs text-slate-400 font-medium mb-4 flex items-center gap-1 h-5">
                                {item.limite > 0 ? (
                                    <>
                                        Objetivo máximo: <span className="font-bold text-slate-500">{item.limite} €</span>
                                    </>
                                ) : (
                                    <span className="opacity-50">Sin límite establecido</span>
                                )}
                            </p>

                            {/* FOOTER / BARRA */}
                            <div className="pt-4 border-t border-slate-50">
                                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden mb-2">
                                    <div 
                                        className={`h-full rounded-full transition-all duration-700 ${theme.bar}`} 
                                        style={{ width: `${percentOfTotal}%` }}
                                    ></div>
                                </div>
                                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase">
                                    <span>Impacto</span>
                                    <span className={item.limite > 0 && item.gasto_actual > item.limite ? "text-red-500" : "text-slate-500"}>
                                        {item.limite > 0 && item.gasto_actual > item.limite ? "EXCEDIDO" : "EN RANGO"}
                                    </span>
                                </div>
                            </div>
                        </div>

                    </div>
                )
            })}
        </div>
      )}
    </div>
  );
}