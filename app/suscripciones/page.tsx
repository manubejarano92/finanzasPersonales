"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; 
import * as LucideIcons from "lucide-react"; 
import { Plus, Calendar, CreditCard, Trash2, Power, Loader2, Zap, Clock, Pencil, X } from "lucide-react"; // <--- Importamos Pencil y X

export default function Suscripciones() {
  
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesMap, setCategoriesMap] = useState<Record<string, any>>({});
  
  // Estado del formulario
  const [isFormOpen, setIsFormOpen] = useState(false); // Cambiado nombre para ser más claro
  const [editingId, setEditingId] = useState<number | null>(null); // <--- ID que estamos editando

  const [newSub, setNewSub] = useState({
    nombre: "",
    monto: "",
    dia_pago: "1",
    mes_pago: "1", 
    frecuencia: "mensual",
    categoria: ""
  });
  
  const [catList, setCatList] = useState<any[]>([]);
  const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);

      const { data: cats } = await supabase.from('categorias').select('*').order('nombre');
      const catMap: Record<string, any> = {};
      if (cats) {
        setCatList(cats);
        cats.forEach(c => {
            catMap[c.nombre] = { icon: c.icono, color: c.color };
        });
      }
      setCategoriesMap(catMap);

      const { data, error } = await supabase
        .from('suscripciones')
        .select('*')
        .order('dia_pago', { ascending: true });

      if (error) throw error;
      setSubs(data || []);

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // --- LÓGICA DE ABRIR/CERRAR FORMULARIO ---
  const openNewForm = () => {
    setEditingId(null); // Limpiamos ID (es nuevo)
    setNewSub({ nombre: "", monto: "", dia_pago: "1", mes_pago: "1", frecuencia: "mensual", categoria: "" });
    setIsFormOpen(true);
  };

  const handleEdit = (sub: any) => {
    setEditingId(sub.id); // Guardamos el ID que editamos
    // Rellenamos el formulario con los datos existentes
    setNewSub({
        nombre: sub.nombre,
        monto: sub.monto.toString(),
        dia_pago: sub.dia_pago.toString(),
        mes_pago: sub.mes_pago ? sub.mes_pago.toString() : "1",
        frecuencia: sub.frecuencia || "mensual",
        categoria: sub.categoria || ""
    });
    setIsFormOpen(true);
    // Hacemos scroll suave hacia arriba por si el usuario está muy abajo
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const closeForm = () => {
    setIsFormOpen(false);
    setEditingId(null);
    setNewSub({ nombre: "", monto: "", dia_pago: "1", mes_pago: "1", frecuencia: "mensual", categoria: "" });
  };

  // --- GUARDAR (CREAR O EDITAR) ---
  const handleSave = async () => {
    if (!newSub.nombre || !newSub.monto || !newSub.dia_pago) {
        alert("Por favor, rellena los datos obligatorios.");
        return;
    }
    
    try {
        const catFinal = newSub.categoria || (catList.length > 0 ? catList[0].nombre : "General");
        const montoFinal = parseFloat(newSub.monto);
        const diaFinal = parseInt(newSub.dia_pago);
        const mesFinal = newSub.frecuencia === 'anual' ? parseInt(newSub.mes_pago) : null;

        if (isNaN(montoFinal) || isNaN(diaFinal)) {
            alert("Datos numéricos inválidos.");
            return;
        }

        const payload = {
            nombre: newSub.nombre,
            monto: montoFinal,
            dia_pago: diaFinal,
            mes_pago: mesFinal,
            frecuencia: newSub.frecuencia,
            categoria: catFinal,
            activo: true // Al editar asumimos que sigue activo, o podrías leer el estado anterior
        };

        if (editingId) {
            // --- MODO EDICIÓN (UPDATE) ---
            const { error } = await supabase
                .from('suscripciones')
                .update(payload)
                .eq('id', editingId);
            if (error) throw error;
        } else {
            // --- MODO CREACIÓN (INSERT) ---
            const { error } = await supabase
                .from('suscripciones')
                .insert([payload]);
            if (error) throw error;
        }

        closeForm();
        fetchData();

    } catch (error: any) {
        console.error("Error:", error);
        alert("Error al guardar: " + (error.message || "Desconocido"));
    }
  };

  const handleDelete = async (id: number) => {
    if(!confirm("¿Eliminar suscripción?")) return;
    await supabase.from('suscripciones').delete().eq('id', id);
    setSubs(subs.filter(s => s.id !== id));
  };

  const toggleActive = async (sub: any) => {
    await supabase.from('suscripciones').update({ activo: !sub.activo }).eq('id', sub.id);
    setSubs(subs.map(s => s.id === sub.id ? { ...s, activo: !s.activo } : s));
  };

  const getCategoryVisuals = (catName: string) => {
    const catData = categoriesMap[catName];
    const IconName = catData?.icon || "Zap";
    const colorName = catData?.color || "slate";

    // @ts-ignore
    const IconComponent = LucideIcons[IconName] || LucideIcons.Zap;
    
    const colors: any = {
        blue: "bg-blue-100 text-blue-600",
        green: "bg-green-100 text-green-600",
        red: "bg-red-100 text-red-600",
        orange: "bg-orange-100 text-orange-600",
        purple: "bg-purple-100 text-purple-600",
        emerald: "bg-emerald-100 text-emerald-600",
        amber: "bg-amber-100 text-amber-600",
        indigo: "bg-indigo-100 text-indigo-600",
        pink: "bg-pink-100 text-pink-600",
        slate: "bg-slate-100 text-slate-600",
    };

    return { icon: IconComponent, style: colors[colorName] || colors.slate };
  };

  const monthlyCostProrated = subs
    .filter(s => s.activo)
    .reduce((acc, curr) => {
        if (curr.frecuencia === 'anual') {
            return acc + (curr.monto / 12);
        }
        return acc + curr.monto;
    }, 0);

  const yearlyTotal = monthlyCostProrated * 12;

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8">
      
      {/* HEADER */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            Suscripciones <Zap className="text-blue-500 fill-blue-500" />
          </h1>
          <p className="text-slate-500">Tus gastos fijos y recurrentes.</p>
        </div>
        
        {/* BOTÓN PRINCIPAL: Cambia según si está abierto o cerrado */}
        {!isFormOpen ? (
            <button 
                onClick={openNewForm}
                className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200 active:scale-95 transform"
            >
                <Plus size={20} /> Añadir Nueva
            </button>
        ) : (
            <button 
                onClick={closeForm}
                className="flex items-center gap-2 bg-slate-200 text-slate-600 px-5 py-2.5 rounded-xl font-medium hover:bg-slate-300 transition-colors"
            >
                <X size={20} /> Cancelar
            </button>
        )}
      </div>

      {/* TARJETA RESUMEN */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-600 to-indigo-700 p-6 rounded-2xl text-white shadow-xl shadow-blue-100">
            <h3 className="text-blue-100 font-medium mb-1 flex items-center gap-2">
                <CreditCard size={18}/> Coste Mensual Real (Promedio)
            </h3>
            <div className="flex items-baseline gap-1">
                <span className="text-4xl font-bold">{monthlyCostProrated.toFixed(2)}</span>
                <span className="text-xl opacity-80">€/mes</span>
            </div>
            <p className="text-sm text-blue-200 mt-4 pt-4 border-t border-white/10">
                Total anual proyectado: <span className="font-bold text-white">{yearlyTotal.toFixed(0)}€</span>
            </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm flex flex-col justify-center">
             <div className="flex items-center gap-2 mb-2 text-slate-800 font-bold">
                <Clock className="text-amber-500" size={20}/>
                <span>¿Por qué promedio?</span>
             </div>
             <p className="text-slate-500 text-sm">
                Hemos dividido tus pagos anuales entre 12 meses. Así sabes cuánto dinero deberías "apartar" cada mes para que no te pille por sorpresa.
             </p>
        </div>
      </div>

      {/* FORMULARIO DE AÑADIR / EDITAR */}
      {isFormOpen && (
        <div className="bg-white p-6 rounded-2xl shadow-md border border-slate-200 animate-in slide-in-from-top-4 ring-2 ring-blue-100">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                {editingId ? <><Pencil size={18} className="text-blue-500"/> Editar Suscripción</> : <><Plus size={18} className="text-blue-500"/> Nueva Suscripción</>}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div className="lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500">FRECUENCIA</label>
                    <select className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={newSub.frecuencia} onChange={e => setNewSub({...newSub, frecuencia: e.target.value})}
                    >
                        <option value="mensual">Mensual</option>
                        <option value="anual">Anual</option>
                    </select>
                </div>
                
                <div className="lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500">SERVICIO</label>
                    <input type="text" placeholder="Ej: Amazon Prime" className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={newSub.nombre} onChange={e => setNewSub({...newSub, nombre: e.target.value})}
                    />
                </div>
                
                <div className="lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500">PRECIO (€)</label>
                    <input type="number" placeholder="0.00" className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={newSub.monto} onChange={e => setNewSub({...newSub, monto: e.target.value})}
                    />
                </div>
                
                <div className="lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500">
                        {newSub.frecuencia === 'anual' ? 'FECHA COBRO' : 'DÍA DEL MES'}
                    </label>
                    <div className="flex gap-1">
                        <input type="number" min="1" max="31" placeholder="Día" className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                            value={newSub.dia_pago} onChange={e => setNewSub({...newSub, dia_pago: e.target.value})}
                        />
                        {newSub.frecuencia === 'anual' && (
                            <select className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                                value={newSub.mes_pago} onChange={e => setNewSub({...newSub, mes_pago: e.target.value})}
                            >
                                {meses.map((m, i) => <option key={i} value={i+1}>{m}</option>)}
                            </select>
                        )}
                    </div>
                </div>

                <div className="lg:col-span-1">
                    <label className="text-xs font-bold text-slate-500">CATEGORÍA</label>
                    <select className="w-full p-2 border rounded-lg bg-slate-50 focus:ring-2 focus:ring-blue-500 outline-none"
                        value={newSub.categoria} onChange={e => setNewSub({...newSub, categoria: e.target.value})}
                    >
                        {catList.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}
                    </select>
                </div>
            </div>
            <button onClick={handleSave} className="mt-4 w-full bg-blue-600 text-white py-2 rounded-lg font-bold hover:bg-blue-700 transition-colors">
                {editingId ? "Actualizar Suscripción" : "Guardar Suscripción"}
            </button>
        </div>
      )}

      {/* LISTA DE SUSCRIPCIONES */}
      <div className="space-y-3">
        {loading ? <Loader2 className="animate-spin text-slate-400 mx-auto" /> : 
         subs.map((sub) => {
            const visual = getCategoryVisuals(sub.categoria);
            const Icon = visual.icon;
            const isAnnual = sub.frecuencia === 'anual';
            
            // Si estamos editando ESTE elemento, lo marcamos visualmente
            const isEditingThis = editingId === sub.id;

            return (
                <div key={sub.id} className={`flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 rounded-xl border transition-all gap-4 ${isEditingThis ? 'ring-2 ring-blue-500 bg-blue-50' : (sub.activo ? 'bg-white border-slate-100 shadow-sm' : 'bg-slate-50 border-slate-100 opacity-60 grayscale')}`}>
                    
                    <div className="flex items-center gap-4 w-full sm:w-auto">
                        {/* FECHA (Día para mensual, Día/Mes para anual) */}
                        <div className={`flex flex-col items-center justify-center w-14 h-14 rounded-xl border ${isAnnual ? 'bg-amber-50 border-amber-200 text-amber-700' : 'bg-blue-50 border-blue-100 text-blue-600'}`}>
                            <span className={`text-[9px] uppercase font-bold ${isAnnual ? 'text-amber-500' : 'text-blue-400'}`}>
                                {isAnnual ? 'ANUAL' : 'DÍA'}
                            </span>
                            <span className="text-lg font-bold leading-none mt-0.5">
                                {sub.dia_pago}
                            </span>
                            {isAnnual && (
                                <span className="text-[9px] font-bold uppercase mt-0.5">
                                    {meses[sub.mes_pago - 1]}
                                </span>
                            )}
                        </div>

                        {/* INFO */}
                        <div>
                            <h4 className="font-bold text-slate-800 text-lg flex items-center gap-2">
                                {sub.nombre}
                                {!sub.activo && <span className="text-xs bg-slate-200 text-slate-500 px-2 py-0.5 rounded-full">Pausada</span>}
                            </h4>
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <span className={`flex items-center gap-1 px-2 py-0.5 rounded text-xs font-medium ${visual.style.replace('text-', 'bg-').replace('600', '100')} ${visual.style.split(' ')[1]}`}>
                                    <Icon size={12} /> {sub.categoria}
                                </span>
                                {isAnnual && <span className="text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-100">Pago Anual</span>}
                            </div>
                        </div>
                    </div>

                    <div className="flex items-center justify-between w-full sm:w-auto gap-6 pl-16 sm:pl-0">
                        <div className="text-right">
                             <span className="text-xl font-bold text-slate-800 block">{sub.monto.toFixed(2)} €</span>
                             {isAnnual && <span className="text-xs text-slate-400 font-medium">({(sub.monto/12).toFixed(2)}€/mes)</span>}
                        </div>
                        
                        {/* GRUPO DE BOTONES: PAUSAR | EDITAR | BORRAR */}
                        <div className="flex items-center gap-1 pl-4 border-l border-slate-100">
                            <button 
                                onClick={() => toggleActive(sub)}
                                title={sub.activo ? "Pausar suscripción" : "Reactivar"}
                                className={`p-2 rounded-lg transition-colors ${sub.activo ? 'text-green-600 bg-green-50 hover:bg-green-100' : 'text-slate-400 bg-slate-200 hover:bg-slate-300'}`}
                            >
                                <Power size={18} />
                            </button>
                            
                            {/* BOTÓN DE EDITAR NUEVO */}
                            <button 
                                onClick={() => handleEdit(sub)}
                                title="Editar precio o fecha"
                                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            >
                                <Pencil size={18} />
                            </button>

                            <button 
                                onClick={() => handleDelete(sub.id)}
                                title="Eliminar permanentemente"
                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                            >
                                <Trash2 size={18} />
                            </button>
                        </div>
                    </div>

                </div>
            )
         })
        }
      </div>

    </div>
  );
}