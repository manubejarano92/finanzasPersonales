"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import BudgetModal from "@/components/BudgetModal"; 
import DeleteModal from "@/components/DeleteModal"; 
import * as LucideIcons from "lucide-react"; 
import { Plus, AlertCircle, CheckCircle, Loader2, HelpCircle, Trash2, Pencil } from "lucide-react"; // <--- AÑADIDO: Pencil

export default function Presupuesto() {
  
  const [data, setData] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estados para Modales
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  
  // --- NUEVO: Estado para editar ---
  const [editingBudget, setEditingBudget] = useState<any>(null);
  
  const [categoriesMap, setCategoriesMap] = useState<Record<string, any>>({});

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      const { data: cats } = await supabase.from('categorias').select('*');
      const catMap: Record<string, any> = {};
      if (cats) {
        cats.forEach(c => {
            catMap[c.nombre] = { icon: c.icono, color: c.color };
        });
      }
      setCategoriesMap(catMap);

      const { data: presupuestos, error: errorPresu } = await supabase.from('presupuestos').select('*');
      if (errorPresu) throw errorPresu;

      const date = new Date();
      const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
      const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString();

      const { data: transacciones, error: errorTrans } = await supabase
        .from('transacciones')
        .select('*')
        .gte('fecha', firstDay)
        .lte('fecha', lastDay);

      if (errorTrans) throw errorTrans;

      const budgetData = presupuestos?.map((presupuesto) => {
        const gastadoReal = transacciones
          ?.filter((t) => t.categoria === presupuesto.categoria && t.tipo === 'gasto')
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

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      const { error } = await supabase.from('presupuestos').delete().eq('id', deleteId);
      if (error) throw error;
      setData(data.filter(item => item.id !== deleteId));
      setDeleteId(null); 
    } catch (error) {
      alert("Error al borrar el presupuesto.");
    } finally {
      setDeleting(false);
    }
  };

  // --- NUEVO: Manejar Edición ---
  const handleEdit = (budget: any) => {
    setEditingBudget(budget);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingBudget(null); // Limpiamos al cerrar
  };

  const getCategoryVisuals = (catName: string) => {
    const catData = categoriesMap[catName];
    let IconName = "Tag";
    let colorName = "gray";

    if (catData) {
        IconName = catData.icon || "Tag";
        colorName = catData.color || "blue";
    }

    // @ts-ignore
    const IconComponent = LucideIcons[IconName] || LucideIcons.HelpCircle;

    const colors: any = {
        blue: { bg: "bg-blue-100", text: "text-blue-600", bar: "bg-blue-500", badge: "bg-blue-50 text-blue-700 border-blue-200" },
        green: { bg: "bg-green-100", text: "text-green-600", bar: "bg-green-500", badge: "bg-green-50 text-green-700 border-green-200" },
        red: { bg: "bg-red-100", text: "text-red-600", bar: "bg-red-500", badge: "bg-red-50 text-red-700 border-red-200" },
        orange: { bg: "bg-orange-100", text: "text-orange-600", bar: "bg-orange-500", badge: "bg-orange-50 text-orange-700 border-orange-200" },
        purple: { bg: "bg-purple-100", text: "text-purple-600", bar: "bg-purple-500", badge: "bg-purple-50 text-purple-700 border-purple-200" },
        emerald: { bg: "bg-emerald-100", text: "text-emerald-600", bar: "bg-emerald-500", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
        amber: { bg: "bg-amber-100", text: "text-amber-600", bar: "bg-amber-500", badge: "bg-amber-50 text-amber-700 border-amber-200" },
        indigo: { bg: "bg-indigo-100", text: "text-indigo-600", bar: "bg-indigo-500", badge: "bg-indigo-50 text-indigo-700 border-indigo-200" },
        pink: { bg: "bg-pink-100", text: "text-pink-600", bar: "bg-pink-500", badge: "bg-pink-50 text-pink-700 border-pink-200" },
        slate: { bg: "bg-slate-100", text: "text-slate-600", bar: "bg-slate-500", badge: "bg-slate-50 text-slate-700 border-slate-200" },
        gray: { bg: "bg-slate-100", text: "text-slate-600", bar: "bg-slate-500", badge: "bg-slate-50 text-slate-700 border-slate-200" },
    };

    return { icon: IconComponent, theme: colors[colorName] || colors.gray };
  };

  const totalSpent = data.reduce((acc, curr) => acc + curr.spent, 0);
  const totalLimit = data.reduce((acc, curr) => acc + curr.limite, 0);
  const totalPercentage = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
      
      {isModalOpen && (
        <BudgetModal 
            isOpen={isModalOpen}
            onClose={handleCloseModal} // Usamos la nueva función de cierre
            onSuccess={fetchData} 
            budgetToEdit={editingBudget} // Pasamos el presupuesto a editar
        />
      )}

      <DeleteModal 
        isOpen={!!deleteId} 
        onClose={() => setDeleteId(null)} 
        onConfirm={confirmDelete} 
        loading={deleting} 
      />

      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Presupuesto Mensual</h1>
          <p className="text-slate-500">Mantén tus gastos bajo control.</p>
        </div>
        
        <button 
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200 active:scale-95 transform"
        >
          <Plus size={20} />
          Nuevo Presupuesto
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-64 text-slate-400">
            <Loader2 className="animate-spin mr-2" /> Cargando...
        </div>
      ) : data.length === 0 ? (
        <div className="text-slate-400 text-center py-20 bg-white rounded-2xl border border-dashed border-slate-200">
            <p className="mb-4">No tienes presupuestos definidos.</p>
            <button onClick={() => setIsModalOpen(true)} className="text-blue-600 font-bold hover:underline">
                Crea el primero ahora
            </button>
        </div>
      ) : (
        <>
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex justify-between items-end mb-4">
                <div>
                    <h2 className="text-lg font-bold text-slate-700 mb-1">Total Gastado (Este Mes)</h2>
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

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {data.map((item) => {
                const percentage = item.limite > 0 ? Math.round((item.spent / item.limite) * 100) : 0;
                
                const visual = getCategoryVisuals(item.categoria);
                const Icon = visual.icon;
                const theme = visual.theme;

                const isOverLimit = item.spent > item.limite;
                
                const finalBg = isOverLimit ? "bg-red-100" : theme.bg;
                const finalText = isOverLimit ? "text-red-600" : theme.text;
                const finalBar = isOverLimit ? "bg-red-500" : theme.bar;
                const finalBadge = isOverLimit ? "bg-red-50 text-red-700 border-red-200" : theme.badge;

                return (
                    <div key={item.id} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-md transition-shadow relative">
                    
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-4">
                            <div className={`p-3 rounded-full ${finalBg} ${finalText}`}>
                                <Icon size={20} strokeWidth={2.5} />
                            </div>
                            <div>
                                <h4 className="font-bold text-slate-800 text-lg leading-tight">{item.categoria}</h4>
                                <span className={`inline-block mt-1 px-2 py-0.5 rounded text-xs font-bold border ${finalBadge}`}>
                                    {percentage}%
                                </span>
                            </div>
                        </div>

                        {/* ACCIONES (EDITAR Y BORRAR) */}
                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                                onClick={() => handleEdit(item)}
                                className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                title="Editar límite"
                            >
                                <Pencil size={18} />
                            </button>
                            <button 
                                onClick={() => setDeleteId(item.id)}
                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                                title="Borrar presupuesto"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>

                    <div className="mb-3 flex justify-between items-end">
                        <span className={`text-2xl font-bold ${isOverLimit ? 'text-red-600' : 'text-slate-800'}`}>
                            {item.spent.toFixed(0)}€
                        </span>
                        <span className="text-sm text-slate-400 mb-1">meta: {item.limite}€</span>
                    </div>

                    <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div 
                        className={`h-full rounded-full ${finalBar}`} 
                        style={{ width: `${Math.min(percentage, 100)}%` }}
                        ></div>
                    </div>

                    </div>
                );
                })}

                <button 
                    onClick={() => setIsModalOpen(true)}
                    className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-blue-300 hover:text-blue-500 transition-colors h-full min-h-[180px]"
                >
                    <Plus size={24} />
                    <span className="font-medium">Crear Nuevo Presupuesto</span>
                </button>
            </div>
        </>
      )}
    </div>
  );
}