"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import { X, Loader2, Save, Wallet, ArrowRightLeft } from "lucide-react"; 

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  transactionToEdit?: any;
}

export default function TransactionModal({ isOpen, onClose, onSuccess, transactionToEdit }: Props) {
  const [loading, setLoading] = useState(false);
  
  const [categorias, setCategorias] = useState<any[]>([]);
  const [cuentas, setCuentas] = useState<any[]>([]);

  const [formData, setFormData] = useState({
    descripcion: "",
    monto: "",
    tipo: "gasto", 
    categoria: "",
    cuenta_id: "",        
    cuenta_destino_id: "", 
    fecha: new Date().toISOString().split('T')[0]
  });

  // --- TEMA DE COLORES ---
  const getTheme = (tipo: string) => {
    switch (tipo) {
      case 'ingreso':
        return {
          bg: "bg-green-50",
          border: "border-green-200",
          inputBg: "bg-white",
          text: "text-green-800",
          label: "text-green-600",
          ring: "focus:ring-green-500",
          button: "bg-green-600 hover:bg-green-700"
        };
      case 'transferencia':
        return {
          bg: "bg-blue-50",
          border: "border-blue-200",
          inputBg: "bg-white",
          text: "text-blue-800",
          label: "text-blue-600",
          ring: "focus:ring-blue-500",
          button: "bg-blue-600 hover:bg-blue-700"
        };
      default: // Gasto
        return {
          bg: "bg-red-50",
          border: "border-red-200",
          inputBg: "bg-white",
          text: "text-red-800",
          label: "text-red-600",
          ring: "focus:ring-red-500",
          button: "bg-red-600 hover:bg-red-700" // <--- AHORA ES ROJO
        };
    }
  };

  const theme = getTheme(formData.tipo);

  useEffect(() => {
    if (isOpen) fetchData();
  }, [isOpen]);

  useEffect(() => {
    if (transactionToEdit && cuentas.length > 0) {
      setFormData({
        descripcion: transactionToEdit.descripcion,
        monto: transactionToEdit.monto.toString(),
        tipo: transactionToEdit.tipo.includes('transferencia') ? 'transferencia' : transactionToEdit.tipo,
        categoria: transactionToEdit.categoria,
        cuenta_id: transactionToEdit.cuenta_id || cuentas[0].id,
        cuenta_destino_id: "", 
        fecha: transactionToEdit.fecha.split('T')[0]
      });
    } else if (!transactionToEdit && cuentas.length > 0) {
       setFormData(prev => ({ 
           ...prev, 
           descripcion: "", 
           monto: "", 
           tipo: "gasto",
           cuenta_id: cuentas[0].id,
           cuenta_destino_id: cuentas.length > 1 ? cuentas[1].id : "" 
        }));
    }
  }, [transactionToEdit, isOpen, cuentas]);

  async function fetchData() {
    const { data: cats } = await supabase.from('categorias').select('*').order('nombre');
    const { data: accs } = await supabase.from('cuentas').select('*').order('id');
    
    if (cats) {
      setCategorias(cats);
      if (!transactionToEdit && !formData.categoria && cats.length > 0) {
        setFormData(prev => ({ ...prev, categoria: cats[0].nombre }));
      }
    }

    if (accs) {
        setCuentas(accs);
        if (!transactionToEdit && !formData.cuenta_id && accs.length > 0) {
            setFormData(prev => ({ ...prev, cuenta_id: accs[0].id }));
        }
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const montoFinal = parseFloat(formData.monto);

      if (formData.tipo === 'transferencia') {
          if (!formData.cuenta_id || !formData.cuenta_destino_id) {
              alert("Selecciona cuenta origen y destino");
              setLoading(false);
              return;
          }
          if (formData.cuenta_id === formData.cuenta_destino_id) {
              alert("La cuenta origen y destino no pueden ser la misma");
              setLoading(false);
              return;
          }

          const salida = {
              descripcion: `Transferencia a: ${cuentas.find(c => c.id == formData.cuenta_destino_id)?.nombre}`,
              monto: montoFinal,
              tipo: 'transferencia_salida',
              categoria: 'Transferencia',
              cuenta_id: formData.cuenta_id,
              fecha: formData.fecha
          };

          const entrada = {
              descripcion: `Transferencia desde: ${cuentas.find(c => c.id == formData.cuenta_id)?.nombre}`,
              monto: montoFinal,
              tipo: 'transferencia_entrada',
              categoria: 'Transferencia',
              cuenta_id: formData.cuenta_destino_id,
              fecha: formData.fecha
          };

          const { error } = await supabase.from('transacciones').insert([salida, entrada]);
          if (error) throw error;

      } else {
          const payload = {
            descripcion: formData.descripcion,
            monto: montoFinal,
            tipo: formData.tipo,
            categoria: formData.categoria || "General",
            cuenta_id: formData.cuenta_id,
            fecha: formData.fecha
          };

          if (transactionToEdit) {
            const { error } = await supabase.from('transacciones').update(payload).eq('id', transactionToEdit.id);
            if (error) throw error;
          } else {
            const { error } = await supabase.from('transacciones').insert([payload]);
            if (error) throw error;
          }
      }

      onSuccess();
      onClose();
      
      if (!transactionToEdit && cuentas.length > 0) {
          setFormData({
              descripcion: "", monto: "", tipo: "gasto", 
              categoria: categorias[0]?.nombre || "", 
              cuenta_id: cuentas[0]?.id, 
              cuenta_destino_id: "",
              fecha: new Date().toISOString().split('T')[0] 
            });
      }

    } catch (error) {
      console.error("Error:", error);
      alert("Error al guardar.");
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden zoom-in-95 transition-all">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-white">
          <h2 className="font-bold text-lg text-slate-800">
            {transactionToEdit ? "Editar Movimiento" : "Nuevo Movimiento"}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-500 transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          <div className="flex bg-slate-100 p-1 rounded-xl">
            <button
                type="button"
                onClick={() => setFormData({...formData, tipo: 'gasto'})}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${formData.tipo === 'gasto' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Gasto
            </button>
            <button
                type="button"
                onClick={() => setFormData({...formData, tipo: 'ingreso'})}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${formData.tipo === 'ingreso' ? 'bg-white text-green-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                Ingreso
            </button>
            <button
                type="button"
                onClick={() => setFormData({...formData, tipo: 'transferencia'})}
                className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all flex items-center justify-center gap-1 ${formData.tipo === 'transferencia' ? 'bg-white text-blue-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
                <ArrowRightLeft size={14}/> Transf.
            </button>
          </div>

          <div className={`p-5 rounded-2xl border ${theme.bg} ${theme.border} space-y-4 transition-colors duration-300`}>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className={`block text-xs font-bold mb-1 uppercase ${theme.label}`}>Monto (€)</label>
                    <input 
                        required 
                        type="number" 
                        step="0.01"
                        placeholder="0.00" 
                        value={formData.monto}
                        onChange={(e) => setFormData({...formData, monto: e.target.value})}
                        className={`w-full px-4 py-2 border rounded-xl outline-none font-bold text-lg ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                    />
                </div>
                <div>
                    <label className={`block text-xs font-bold mb-1 uppercase ${theme.label}`}>Fecha</label>
                    <input 
                        required 
                        type="date" 
                        value={formData.fecha}
                        onChange={(e) => setFormData({...formData, fecha: e.target.value})}
                        className={`w-full px-4 py-2 border rounded-xl outline-none h-[46px] ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                    />
                </div>
              </div>

              {formData.tipo === 'transferencia' ? (
                  <div className="space-y-4 animate-in fade-in">
                      <div>
                        <label className={`block text-xs font-bold mb-1 uppercase flex items-center gap-1 ${theme.label}`}>
                             Desde (Origen)
                        </label>
                        <select 
                          value={formData.cuenta_id}
                          onChange={(e) => setFormData({...formData, cuenta_id: e.target.value})}
                          className={`w-full px-4 py-2 border rounded-xl outline-none appearance-none ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                        >
                          {cuentas.map((acc) => (
                            <option key={acc.id} value={acc.id}>{acc.nombre}</option>
                          ))}
                        </select>
                      </div>
                      
                      <div className="flex justify-center -my-2 relative z-10">
                          <div className={`p-1.5 rounded-full border ${theme.inputBg} ${theme.border} ${theme.label}`}>
                              <ArrowRightLeft size={16} />
                          </div>
                      </div>

                      <div>
                        <label className={`block text-xs font-bold mb-1 uppercase flex items-center gap-1 ${theme.label}`}>
                             Hacia (Destino)
                        </label>
                        <select 
                          value={formData.cuenta_destino_id}
                          onChange={(e) => setFormData({...formData, cuenta_destino_id: e.target.value})}
                          className={`w-full px-4 py-2 border rounded-xl outline-none appearance-none ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                        >
                          <option value="">Seleccionar destino...</option>
                          {cuentas.filter(c => c.id != formData.cuenta_id).map((acc) => (
                            <option key={acc.id} value={acc.id}>{acc.nombre}</option>
                          ))}
                        </select>
                      </div>
                  </div>
              ) : (
                 <div className="space-y-4 animate-in fade-in">
                     <div>
                        <label className={`block text-xs font-bold mb-1 uppercase ${theme.label}`}>Descripción</label>
                        <input 
                            required 
                            type="text" 
                            placeholder={formData.tipo === 'gasto' ? "Ej: Cena" : "Ej: Nómina"}
                            value={formData.descripcion}
                            onChange={(e) => setFormData({...formData, descripcion: e.target.value})}
                            className={`w-full px-4 py-2 border rounded-xl outline-none ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                        />
                     </div>

                     <div className="grid grid-cols-2 gap-4">
                         <div>
                            <label className={`block text-xs font-bold mb-1 uppercase ${theme.label}`}>Categoría</label>
                            <select 
                              value={formData.categoria}
                              onChange={(e) => setFormData({...formData, categoria: e.target.value})}
                              className={`w-full px-4 py-2 border rounded-xl outline-none appearance-none ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                            >
                              {categorias.map((cat) => (
                                <option key={cat.id} value={cat.nombre}>{cat.nombre}</option>
                              ))}
                            </select>
                         </div>

                         <div>
                            <label className={`block text-xs font-bold mb-1 uppercase flex items-center gap-1 ${theme.label}`}>
                                <Wallet size={12}/> Cuenta
                            </label>
                            <select 
                              value={formData.cuenta_id}
                              onChange={(e) => setFormData({...formData, cuenta_id: e.target.value})}
                              className={`w-full px-4 py-2 border rounded-xl outline-none appearance-none ${theme.inputBg} ${theme.border} focus:ring-2 ${theme.ring}`}
                            >
                              {cuentas.map((acc) => (
                                <option key={acc.id} value={acc.id}>{acc.nombre}</option>
                              ))}
                            </select>
                         </div>
                     </div>
                 </div>
              )}
          </div>

          <button 
            type="submit" 
            disabled={loading} 
            className={`w-full mt-4 text-white font-bold py-3.5 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-slate-200 hover:shadow-xl disabled:opacity-50 ${theme.button}`}
          >
            {loading ? <Loader2 className="animate-spin" /> : <Save size={20} />}
            {loading ? "Guardando..." : 
             formData.tipo === 'transferencia' ? "Confirmar Transferencia" :
             "Guardar Movimiento"}
          </button>

        </form>
      </div>
    </div>
  );
}