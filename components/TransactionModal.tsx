"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { X, Loader2, Save } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transactionToEdit?: any; // <--- NUEVO: Recibimos la transacción a editar (opcional)
}

export default function TransactionModal({ isOpen, onClose, onSuccess, transactionToEdit }: Props) {
  const [loading, setLoading] = useState(false);
  const [categorias, setCategorias] = useState<any[]>([]);
  
  const [formData, setFormData] = useState({
    descripcion: "",
    monto: "",
    fecha: new Date().toISOString().split('T')[0],
    categoria: "",
    tipo: "gasto"
  });

  // 1. Cargar Categorías
  useEffect(() => {
    if (isOpen) fetchCategorias();
  }, [isOpen]);

  // 2. DETECTAR EDICIÓN: Si nos pasan una transacción, rellenamos el formulario
  useEffect(() => {
    if (transactionToEdit) {
      setFormData({
        descripcion: transactionToEdit.descripcion,
        // Convertimos a positivo para el input, el signo lo gestiona el botón tipo
        monto: Math.abs(transactionToEdit.monto).toString(), 
        fecha: transactionToEdit.fecha,
        categoria: transactionToEdit.categoria,
        tipo: transactionToEdit.tipo
      });
    } else {
      // Si no hay edición (es crear nuevo), limpiamos
      setFormData({
        descripcion: "",
        monto: "",
        fecha: new Date().toISOString().split('T')[0],
        categoria: "", // Se llenará con la primera categoría al cargar
        tipo: "gasto"
      });
    }
  }, [transactionToEdit, isOpen]);

  async function fetchCategorias() {
    const { data } = await supabase
      .from('categorias')
      .select('*')
      .order('nombre', { ascending: true });
    
    if (data) {
      setCategorias(data);
      // Si es nuevo y no hay categoría seleccionada, ponemos la primera
      if (!transactionToEdit && !formData.categoria && data.length > 0) {
        setFormData(prev => ({ ...prev, categoria: data[0].nombre }));
      }
    }
  }

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const montoFinal = formData.tipo === 'gasto' 
        ? -Math.abs(Number(formData.monto)) 
        : Math.abs(Number(formData.monto));

      // Aseguramos que haya categoría
      const catFinal = formData.categoria || (categorias.length > 0 ? categorias[0].nombre : "General");

      if (transactionToEdit) {
        // --- MODO EDICIÓN (UPDATE) ---
        const { error } = await supabase
          .from('transacciones')
          .update({
            descripcion: formData.descripcion,
            monto: montoFinal,
            fecha: formData.fecha,
            categoria: catFinal,
            tipo: formData.tipo
          })
          .eq('id', transactionToEdit.id); // Importante: buscar por ID

        if (error) throw error;

      } else {
        // --- MODO CREACIÓN (INSERT) ---
        const { error } = await supabase
          .from('transacciones')
          .insert([{
            descripcion: formData.descripcion,
            monto: montoFinal,
            fecha: formData.fecha,
            categoria: catFinal,
            tipo: formData.tipo
          }]);

        if (error) throw error;
      }

      onSuccess();
      onClose();
      // Limpiamos solo si era crear, aunque el useEffect lo gestiona también
      if (!transactionToEdit) setFormData({ ...formData, descripcion: "", monto: "" });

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
          <h2 className="font-bold text-lg text-slate-800">
            {transactionToEdit ? "Editar Movimiento" : "Nuevo Movimiento"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          
          <div className="grid grid-cols-2 gap-4 p-1 bg-slate-100 rounded-xl">
            <button type="button" onClick={() => setFormData({...formData, tipo: 'gasto'})}
              className={`py-2 text-sm font-bold rounded-lg transition-all ${formData.tipo === 'gasto' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              Gasto
            </button>
            <button type="button" onClick={() => setFormData({...formData, tipo: 'ingreso'})}
              className={`py-2 text-sm font-bold rounded-lg transition-all ${formData.tipo === 'ingreso' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
              Ingreso
            </button>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Descripción</label>
            <input required type="text" placeholder="Ej: Compra Mercadona" value={formData.descripcion}
              onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Monto (€)</label>
                <input required type="number" step="0.01" placeholder="0.00" value={formData.monto}
                  onChange={(e) => setFormData({...formData, monto: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
                />
            </div>
            <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Categoría</label>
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
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Fecha</label>
            <input type="date" required value={formData.fecha}
              onChange={(e) => setFormData({...formData, fecha: e.target.value})}
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none"
            />
          </div>

          <button type="submit" disabled={loading} className="w-full mt-4 bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50">
            {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
            {loading ? "Guardando..." : (transactionToEdit ? "Actualizar" : "Guardar Movimiento")}
          </button>

        </form>
      </div>
    </div>
  );
}