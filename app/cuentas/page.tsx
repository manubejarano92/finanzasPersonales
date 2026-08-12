"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import DialogModal from "@/components/DialogModal"; 
import * as LucideIcons from "lucide-react"; 
import { Plus, Wallet, CreditCard, Banknote, PiggyBank, Pencil, Trash2, Loader2 } from "lucide-react";

export default function Cuentas() {
  
  const [cuentas, setCuentas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [balances, setBalances] = useState<Record<number, number>>({});

  // Estados Modal y Formulario
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Estado Dialogo
  const [dialog, setDialog] = useState({ isOpen: false, type: "info" as any, title: "", message: "", action: null as any });

  const [formData, setFormData] = useState({
    nombre: "",
    tipo: "banco",
    saldo_inicial: "0",
    color: "blue"
  });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      const { data: accounts, error: errCuentas } = await supabase
        .from('cuentas')
        .select('*')
        .order('id', { ascending: true });
        
      if (errCuentas) throw errCuentas;

      // Traemos tipo, monto y cuenta_id
      const { data: txs } = await supabase.from('transacciones').select('cuenta_id, monto, tipo');
      
      const newBalances: Record<number, number> = {};

      if (accounts) {
          accounts.forEach(acc => {
              let total = Number(acc.saldo_inicial) || 0;
              const accountTxs = txs?.filter(t => t.cuenta_id === acc.id) || [];
              
              accountTxs.forEach(t => {
                  const montoReal = Math.abs(Number(t.monto));
                  const tipoLimpio = t.tipo ? t.tipo.toLowerCase().trim() : 'gasto';

                  // --- LÓGICA ACTUALIZADA PARA TRANSFERENCIAS ---
                  // Sumamos si es Ingreso O Entrada de dinero por transferencia
                  if (tipoLimpio === 'ingreso' || tipoLimpio === 'transferencia_entrada') {
                      total += montoReal;
                  } 
                  // Restamos si es Gasto O Salida de dinero por transferencia
                  else {
                      total -= montoReal;
                  }
              });

              newBalances[acc.id] = total;
          });
          setCuentas(accounts);
          setBalances(newBalances);
      }

    } catch (error) {
      console.error("Error cargando cuentas:", error);
    } finally {
      setLoading(false);
    }
  }

  // --- UI HELPERS ---
  const getAccountStyle = (tipo: string, color: string) => {
    const gradients: any = {
        blue: "from-blue-600 to-blue-800",
        purple: "from-purple-600 to-purple-800",
        green: "from-emerald-500 to-emerald-700",
        black: "from-slate-700 to-slate-900",
        red: "from-red-600 to-red-800",
        orange: "from-orange-500 to-orange-700"
    };
    
    let Icon = Wallet;
    if (tipo === 'banco') Icon = CreditCard;
    if (tipo === 'efectivo') Icon = Banknote;
    if (tipo === 'ahorro') Icon = PiggyBank;

    return { 
        gradient: gradients[color] || gradients.blue,
        icon: Icon
    };
  };

  // --- CRUD ---
  const handleSubmit = async () => {
    if (!formData.nombre) return;

    try {
        const payload = {
            nombre: formData.nombre,
            tipo: formData.tipo,
            saldo_inicial: Number(formData.saldo_inicial),
            color: formData.color
        };

        if (editingId) {
            await supabase.from('cuentas').update(payload).eq('id', editingId);
        } else {
            await supabase.from('cuentas').insert([payload]);
        }
        
        setIsFormOpen(false);
        setEditingId(null);
        setFormData({ nombre: "", tipo: "banco", saldo_inicial: "0", color: "blue" });
        fetchData();

    } catch (error) {
        setDialog({ isOpen: true, type: "error", title: "Error", message: "No se pudo guardar la cuenta.", action: null });
    }
  };

  const handleDelete = async (id: number) => {
    try {
        await supabase.from('cuentas').delete().eq('id', id);
        fetchData();
        setDialog({ ...dialog, isOpen: false });
    } catch (error) {
        setDialog({ isOpen: true, type: "error", title: "Error", message: "No se pudo borrar.", action: null });
    }
  };

  const openEdit = (acc: any) => {
    setEditingId(acc.id);
    setFormData({
        nombre: acc.nombre,
        tipo: acc.tipo,
        saldo_inicial: acc.saldo_inicial,
        color: acc.color
    });
    setIsFormOpen(true);
  };

  const totalPatrimony = Object.values(balances).reduce((a, b) => a + b, 0);

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
        <DialogModal 
            isOpen={dialog.isOpen} 
            type={dialog.type} 
            title={dialog.title} 
            message={dialog.message} 
            onClose={() => setDialog({...dialog, isOpen: false})} 
            onConfirm={dialog.action}
        />

        {/* HEADER */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
            <div>
                <h1 className="text-3xl font-bold text-slate-800">Mis Cuentas</h1>
                <p className="text-slate-500">Administra tus fuentes de dinero.</p>
            </div>
            <div className="text-right bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-100">
                <p className="text-xs text-slate-400 font-bold uppercase tracking-wider">Patrimonio Total</p>
                <p className={`text-2xl font-bold ${totalPatrimony >= 0 ? 'text-slate-800' : 'text-red-500'}`}>
                    {totalPatrimony.toLocaleString('es-ES', { style: 'currency', currency: 'EUR' })}
                </p>
            </div>
        </div>

        {/* LISTA DE CUENTAS (GRID) */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            
            {/* CARD: AÑADIR NUEVA */}
            <button 
                onClick={() => { setEditingId(null); setFormData({ nombre: "", tipo: "banco", saldo_inicial: "0", color: "blue" }); setIsFormOpen(true); }}
                className="min-h-[200px] border-2 border-dashed border-slate-300 rounded-3xl flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-white transition-all group"
            >
                <div className="p-4 bg-slate-100 rounded-full group-hover:bg-blue-50 transition-colors">
                    <Plus size={32} />
                </div>
                <span className="font-bold">Añadir Cuenta</span>
            </button>

            {loading ? <Loader2 className="animate-spin text-slate-400" /> : 
             cuentas.map((acc) => {
                const style = getAccountStyle(acc.tipo, acc.color);
                const Icon = style.icon;
                const balance = balances[acc.id] || 0;

                return (
                    <div key={acc.id} className={`relative p-6 rounded-3xl shadow-xl bg-gradient-to-br ${style.gradient} text-white flex flex-col justify-between min-h-[200px] group transition-transform hover:-translate-y-1`}>
                        
                        {/* BOTONES ACCIÓN: SIEMPRE VISIBLES AHORA (z-10) */}
                        <div className="absolute top-4 right-4 flex gap-2 z-10">
                            <button 
                                onClick={(e) => { e.stopPropagation(); openEdit(acc); }} 
                                className="p-2 bg-black/20 hover:bg-black/40 rounded-lg backdrop-blur-sm transition-colors text-white"
                                title="Editar cuenta"
                            >
                                <Pencil size={16} />
                            </button>
                            <button 
                                onClick={(e) => { 
                                    e.stopPropagation(); 
                                    setDialog({ isOpen: true, type: "confirm", title: "¿Borrar cuenta?", message: "Se desvincularán sus transacciones.", action: () => handleDelete(acc.id) }) 
                                }} 
                                className="p-2 bg-black/20 hover:bg-red-500 rounded-lg backdrop-blur-sm transition-colors text-white"
                                title="Borrar cuenta"
                            >
                                <Trash2 size={16} />
                            </button>
                        </div>

                        <div className="flex items-start justify-between">
                            <div className="p-3 bg-white/20 rounded-2xl backdrop-blur-md">
                                <Icon size={24} />
                            </div>
                            {/* ID oculto, no hace falta verlo siempre */}
                        </div>

                        <div>
                            <p className="text-sm opacity-80 mb-1 font-medium tracking-wide uppercase">{acc.tipo}</p>
                            <h3 className="text-xl font-bold truncate pr-16">{acc.nombre}</h3>
                            <div className="mt-4 pt-4 border-t border-white/20 flex justify-between items-end">
                                <div>
                                    <p className="text-xs opacity-70 mb-0.5">Saldo Actual</p>
                                    <p className="text-2xl font-mono font-bold">
                                        {balance.toLocaleString('es-ES', { minimumFractionDigits: 2 })} €
                                    </p>
                                </div>
                                {Number(acc.saldo_inicial) !== 0 && (
                                    <div className="text-right opacity-60 text-xs">
                                        <p>Inicial</p>
                                        <p>{Number(acc.saldo_inicial)}€</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                )
             })
            }
        </div>

        {/* MODAL / FORMULARIO FLOTANTE LATERAL */}
        {isFormOpen && (
            <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:justify-end sm:p-6 bg-slate-900/20 backdrop-blur-sm">
                <div className="bg-white w-full sm:w-[400px] p-6 rounded-t-3xl sm:rounded-3xl shadow-2xl animate-in slide-in-from-bottom sm:slide-in-from-right duration-300">
                    <h2 className="text-xl font-bold text-slate-800 mb-6 flex items-center gap-2">
                        {editingId ? <Pencil size={20}/> : <Plus size={20}/>}
                        {editingId ? "Editar Cuenta" : "Nueva Cuenta"}
                    </h2>
                    
                    <div className="space-y-4">
                        <div>
                            <label className="text-xs font-bold text-slate-500 ml-1">NOMBRE DE LA CUENTA</label>
                            <input type="text" placeholder="Ej: BBVA Principal" className="w-full p-3 bg-slate-50 border rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-medium"
                                value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} autoFocus
                            />
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 ml-1">TIPO</label>
                                <select className="w-full p-3 bg-slate-50 border rounded-xl outline-none"
                                    value={formData.tipo} onChange={e => setFormData({...formData, tipo: e.target.value})}
                                >
                                    <option value="banco">Banco</option>
                                    <option value="efectivo">Efectivo</option>
                                    <option value="tarjeta">Tarjeta</option>
                                    <option value="ahorro">Ahorro / Inversión</option>
                                </select>
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 ml-1">SALDO INICIAL (€)</label>
                                <input type="number" className="w-full p-3 bg-slate-50 border rounded-xl outline-none"
                                    value={formData.saldo_inicial} onChange={e => setFormData({...formData, saldo_inicial: e.target.value})}
                                />
                            </div>
                        </div>

                        <div>
                            <label className="text-xs font-bold text-slate-500 ml-1">COLOR DE TARJETA</label>
                            <div className="flex gap-3 mt-2">
                                {['blue', 'purple', 'black', 'green', 'red', 'orange'].map(c => (
                                    <button 
                                        key={c}
                                        onClick={() => setFormData({...formData, color: c})}
                                        className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${c === formData.color ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : ''}`}
                                        style={{ backgroundColor: c === 'black' ? '#334155' : c }}
                                    ></button>
                                ))}
                            </div>
                        </div>

                        <div className="pt-4 flex gap-3">
                            <button onClick={() => setIsFormOpen(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-50 rounded-xl">Cancelar</button>
                            <button onClick={handleSubmit} className="flex-1 py-3 bg-slate-900 text-white font-bold rounded-xl hover:bg-slate-800 shadow-lg shadow-slate-200">Guardar</button>
                        </div>
                    </div>
                </div>
            </div>
        )}

    </div>
  );
}