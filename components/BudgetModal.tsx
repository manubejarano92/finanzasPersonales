"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
// Ya no importamos CATEGORIAS de utils
import { X, Loader2, Save } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function BudgetModal({ isOpen, onClose, onSuccess }: Props) {
  const [loading, setLoading] = useState(false);
  const [categorias, setCategorias] = useState<any[]>([]); // Estado nuevo

  const [formData, setFormData] = useState({
    categoria: "",
    limite: ""
  });

  // Cargamos categorías al abrir
  useEffect(() => {
    if (isOpen) {
      fetchCategorias();
    }
  }, [isOpen]);

  async function fetchCategorias() {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .order('nombre', { ascending: true });
    
    if (data) {
      setCategorias(data);
      if (!formData.categoria && data.length > 0) {
        setFormData(prev => ({ ...prev, categoria: data[0].nombre }));
      }
    }
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const catFinal = formData.categoria || (categorias.length > 0 ? categorias[0].nombre : "General");

      const { error } = await supabase
        .from('presupuestos')
        .insert([{
            categoria: catFinal,
            limite: Number(formData.limite)
          }]);

      if (error) throw error;
      onSuccess();
      onClose();
      setFormData({ categoria: "", limite: "" });

    } catch (error) {
      console.error("Error:", error);
      alert("Error al guardar.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h2 className="font-bold text-lg text-slate-800">Nuevo Presupuesto</h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
              
              {/* Select conectado a la tabla categorias */}
              <select 
                value={formData.categoria}
                onChange={(e) => setFormData({...formData, categoria: e.target.value})}
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
              >
                {categorias.map((cat) => (
                    <option key={cat.id} value={cat.nombre}>{cat.nombre}</option>
                ))}
              </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Límite Mensual (€)</label>
            <input required type="number" placeholder="Ej: 500" value={formData.limite}
              onChange={(e) => setFormData({...formData, limite: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button type="submit" disabled={loading} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
            {loading ? "Guardando..." : "Crear Presupuesto"}
          </button>

        </form>
      </div>
    </div>
  );
}