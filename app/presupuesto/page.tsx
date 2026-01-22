"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import BudgetModal from "@/components/BudgetModal"; // <--- 1. IMPORTAMOS
import { Plus, AlertCircle, CheckCircle, Car, ShoppingBag, Utensils, Plane, Zap, Wallet, HelpCircle } from "lucide-react";

export default function Presupuesto() {
  
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false); // <--- 2. ESTADO MODAL

  const getCategoryConfig = (catName: string) => {
    switch (catName) {
      case "Comida": return { icon: Utensils, color: "emerald" };
      case "Transporte": return { icon: Car, color: "orange" };
      case "Ocio": return { icon: ShoppingBag, color: "blue" };
      case "Viajes": return { icon: Plane, color: "indigo" };
      case "Casa": return { icon: Zap, color: "amber" };
      case "Nómina": return { icon: Wallet, color: "gray" };
      default: return { icon: HelpCircle, color: "slate" };
    }
  };

  const getColorClasses = (color: string) => {
    switch (color) {
      case "emerald": return { bg: "bg-emerald-100", text: "text-emerald-600", bar: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" };
      case "orange": return { bg: "bg-orange-100", text: "text-orange-600", bar: "bg-orange-500", badge: "bg-orange-50 text-orange-700 border-orange-200" };
      case "blue": return { bg: "bg-blue-100", text: "text-blue-600", bar: "bg-blue-500", badge: "bg-blue-50 text-blue-700 border-blue-200" };
      case "red": return { bg: "bg-red-100", text: "text-red-600", bar: "bg-red-500", badge: "bg-red-50 text-red-700 border-red-200" };
      case "amber": return { bg: "bg-amber-100", text: "text-amber-600", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" };
      case "indigo": return { bg: "bg-indigo-100", text: "text-indigo-600", bar: "bg-indigo-500", badge: "bg-indigo-50 text-indigo-700 border-indigo-200" };
      default: return { bg: "bg-slate-100", text: "text-slate-600", bar: "bg-slate-500", badge: "bg-slate-50 text-slate-700 border-slate-200" };
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const { data: presupuestos, error: errorPresu } = await supabase.from('presupuestos').select('*');
      if (errorPresu) throw errorPresu;

      const { data: transacciones, error: errorTrans } = await supabase.from('transacciones').select('*');
      if (errorTrans) throw errorTrans;

      const budgetData = presupuestos?.map((presupuesto) => {
        const gastadoReal = transacciones
          ?.filter((t) => t.categoria === presupuesto.categoria && t.tipo === 'gasto') // Solo gastos
          .reduce((acc, curr) => acc + Math.abs(curr.monto), 0) || 0;

        return { ...presupuesto, spent: gastadoReal };
      });

      setData(budgetData || []);
    } catch (error) {
      console.error("Error cargando presupuestos:", error);
    } finally {
      setLoading(false);
    }
  }

  const totalSpent = data.reduce((acc, curr) => acc + curr.spent, 0);
  const totalLimit = data.reduce((acc, curr) => acc + curr.limite, 0);
  const totalPercentage = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
      
      {/* 3. AÑADIMOS EL MODAL AQUÍ */}
      {isModalOpen && (
        <BudgetModal 
            isOpen={isModalOpen}
            onClose={() => setIsModalOpen(false)}
            onSuccess={fetchData} // Al guardar, recarga las barras
        />
      )}

      {/* ENCABEZADO */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Presupuesto Mensual</h1>
          <p className="text-slate-500">Mantén tus gastos bajo control.</p>
        </div>
        
        {/* 4. BOTÓN CON CLICK */}
        <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200 active:scale-95 transform"
        >
          <Plus size={20} />
          Nuevo Presupuesto
        </button>
      </div>

      {loading ? (
        <div className="text-slate-400 text-center py-20">Cargando tus presupuestos...</div>
      ) : data.length === 0 ? (
        <div className="text-slate-400 text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
            <p className="mb-4">No tienes presupuestos definidos.</p>
            <button onClick={() => setIsModalOpen(true)} className="text-blue-600 font-bold hover:underline">
                Crea el primero ahora
            </button>
        </div>
      ) : (
        <>
            {/* RESUMEN GLOBAL */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-end mb-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-700 mb-1">Total Gastado</h2>
                    <div className="flex items-baseline gap-2">
                    <span className="text-4xl font-extrabold text-slate-900">{totalSpent.toFixed(0)}€</span>
                    <span className="text-slate-400 font-medium">de {totalLimit}€</span>
                    </div>
                </div>
                <div className="text-right">
                    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-bold ${totalPercentage > 100 ? 'bg-red-100 text-red-600' : 'bg-blue-50 text-blue-600'}`}>
                        {totalPercentage > 100 ? <AlertCircle size={16}/> : <CheckCircle size={16}/>}
                        {totalPercentage}%
                    </span>
                </div>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-4 overflow-hidden">
                <div 
                    className={`h-full rounded-full transition-all duration-500 ${totalPercentage > 100 ? 'bg-red-500' : 'bg-blue-600'}`} 
                    style={{ width: `${Math.min(totalPercentage, 100)}%` }}
                ></div>
                </div>
            </div>

            {/* GRID DE CATEGORÍAS */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.map((item) => {
                const percentage = item.limite > 0 ? Math.round((item.spent / item.limite) * 100) : 0;
                const visualConfig = getCategoryConfig(item.categoria);
                const colors = getColorClasses(visualConfig.color);
                const Icon = visualConfig.icon;
                const isOverLimit = item.spent > item.limite;
                const finalColors = isOverLimit ? getColorClasses("red") : colors;

                return (
                    <div key={item.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-shadow">
                    
                    <div className="flex justify-between items-center mb-6">
                        <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-full ${finalColors.bg} ${finalColors.text}`}>
                            <Icon size={20} strokeWidth={2.5} />
                        </div>
                        <h4 className="font-bold text-slate-800 text-lg">{item.categoria}</h4>
                        </div>
                        <span className={`px-2.5 py-1 rounded-lg text-sm font-bold border ${finalColors.badge}`}>
                            {percentage}%
                        </span>
                    </div>

                    <div className="mb-3 flex justify-between items-end">
                        <span className={`text-2xl font-bold ${isOverLimit ? 'text-red-600' : 'text-slate-800'}`}>
                            {item.spent.toFixed(0)}€
                        </span>
                        <span className="text-sm text-slate-400 mb-1">meta: {item.limite}€</span>
                    </div>

                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div 
                        className={`h-full rounded-full ${finalColors.bar}`} 
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                        ></div>
                    </div>

                    </div>
                );
                })}

                {/* Botón Fake ahora abre el modal de verdad */}
                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-blue-300 hover:text-blue-500 transition-colors h-full min-h-[180px]"
                >
                    <Plus size={24} />
                    <span className="font-medium">Crear Categoría</span>
                </button>
            </div>
        </>
      )}
    </div>
  );
}