"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { X, Loader2, Save, Tag } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  categoryName: string; // <--- OBLIGATORIO: El nombre de la categoría
  currentLimit?: number; // Opcional: El límite actual si ya existe
}

export default function BudgetModal({ isOpen, onClose, onSuccess, categoryName, currentLimit }: Props) {
  const [loading, setLoading] = useState(false);
  const [limite, setLimite] = useState("");

  // Al abrir, si ya hay límite, lo ponemos en el input
  useEffect(() => {
    if (isOpen) {
        setLimite(currentLimit ? currentLimit.toString() : "");
    }
  }, [isOpen, currentLimit]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const limiteFinal = Math.abs(Number(limite));

      // 1. Buscamos si ya existe presupuesto para esta categoría
      const { data: existing } = await supabase
        .from('presupuestos')
        .select('id')
        .eq('categoria', categoryName)
        .single();

      if (existing) {
        // ACTUALIZAR
        if (limiteFinal === 0) {
            // Si pone 0, borramos el presupuesto
            await supabase.from('presupuestos').delete().eq('id', existing.id);
        } else {
            // Actualizamos monto
            await supabase.from('presupuestos').update({ limite: limiteFinal }).eq('id', existing.id);
        }
      } else {
        // CREAR (Solo si es mayor que 0)
        if (limiteFinal > 0) {
            await supabase.from('presupuestos').insert([{ categoria: categoryName, limite: limiteFinal }]);
        }
      }

      onSuccess();
      onClose();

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
          <h2 className="font-bold text-lg text-slate-800 flex items-center gap-2">
            <Tag size={18} className="text-blue-600"/> {categoryName}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <p className="text-sm text-slate-500">
            Establece un límite de gasto mensual para esta categoría.
          </p>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Límite Mensual (€)</label>
            <input 
                autoFocus
                required 
                type="number" 
                min="0"
                step="1"
                placeholder="Ej: 200" 
                value={limite}
                onChange={(e) => setLimite(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none text-lg font-bold text-slate-800"
            />
          </div>

          <button type="submit" disabled={loading} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
            Guardar Meta
          </button>

        </form>
      </div>
    </div>
  );
}