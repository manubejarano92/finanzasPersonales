"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { X, Loader2, Save } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  budgetToEdit?: any; // <--- NUEVO: Recibimos el presupuesto a editar
}

export default function BudgetModal({ isOpen, onClose, onSuccess, budgetToEdit }: Props) {
  const [loading, setLoading] = useState(false);
  const [categorias, setCategorias] = useState<any[]>([]);
  
  // Estado del formulario
  const [formData, setFormData] = useState({
    categoria: "",
    limite: ""
  });

  // 1. Cargar lista de categorías disponibles
  useEffect(() => {
    if (isOpen) fetchCategorias();
  }, [isOpen]);

  // 2. DETECTAR EDICIÓN: Rellenar formulario si hay datos
  useEffect(() => {
    if (budgetToEdit) {
      setFormData({
        categoria: budgetToEdit.categoria,
        limite: budgetToEdit.limite.toString()
      });
    } else {
      // Limpiar si es nuevo
      setFormData({
        categoria: "",
        limite: ""
      });
    }
  }, [budgetToEdit, isOpen]);

  async function fetchCategorias() {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .order('nombre', { ascending: true });
    
    if (data) {
      setCategorias(data);
      // Si estamos creando uno nuevo y no hay categoría seleccionada, ponemos la primera
      if (!budgetToEdit && !formData.categoria && data.length > 0) {
        setFormData(prev => ({ ...prev, categoria: data[0].nombre }));
      }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const limiteFinal = Math.abs(Number(formData.limite));
      const catFinal = formData.categoria || (categorias.length > 0 ? categorias[0].nombre : "General");

      if (budgetToEdit) {
        // --- MODO ACTUALIZAR ---
        const { error } = await supabase
            .from('presupuestos')
            .update({
                categoria: catFinal,
                limite: limiteFinal
            })
            .eq('id', budgetToEdit.id);

        if (error) throw error;

      } else {
        // --- MODO CREAR ---
        // Verificamos si ya existe un presupuesto para esa categoría
        const { data: existente } = await supabase
            .from('presupuestos')
            .select('*')
            .eq('categoria', catFinal)
            .single();

        if (existente) {
            alert(`Ya existe un presupuesto para ${catFinal}. Edítalo en lugar de crear uno nuevo.`);
            setLoading(false);
            return;
        }

        const { error } = await supabase
            .from('presupuestos')
            .insert([{
                categoria: catFinal,
                limite: limiteFinal
            }]);

        if (error) throw error;
      }

      onSuccess();
      onClose();
      if (!budgetToEdit) setFormData({ categoria: "", limite: "" });

    } catch (error) {
      console.error("Error:", error);
      alert("Error al guardar presupuesto.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden zoom-in-95">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="font-bold text-lg text-slate-800">
            {budgetToEdit ? "Editar Presupuesto" : "Nuevo Presupuesto"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
            <select 
              value={formData.categoria}
              onChange={(e) => setFormData({...formData, categoria: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              // Si estamos editando, quizás prefieras bloquear la categoría para no duplicar, 
              // pero lo dejaremos abierto por flexibilidad.
            >
              {categorias.map((cat) => (
                <option key={cat.id} value={cat.nombre}>{cat.nombre}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Límite Mensual (€)</label>
            <input 
                required 
                type="number" 
                min="1"
                placeholder="Ej: 300" 
                value={formData.limite}
                onChange={(e) => setFormData({...formData, limite: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button type="submit" disabled={loading} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
            {loading ? "Guardando..." : (budgetToEdit ? "Actualizar Límite" : "Crear Presupuesto")}
          </button>

        </form>
      </div>
    </div>
  );
}