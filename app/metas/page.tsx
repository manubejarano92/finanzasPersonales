"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; 
import * as LucideIcons from "lucide-react"; 
import { Trophy, Plus, Target, Calendar, CheckCircle, X, Loader2, PiggyBank, Plane, Car, Home, Laptop, Smartphone, Gift, Pencil } from "lucide-react";
import DialogModal from "@/components/DialogModal";

export default function Metas() {
  
  const [metas, setMetas] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
  // Estado Formulario (Crear/Editar)
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  
  // Estado "Añadir Dinero"
  const [addingMoneyId, setAddingMoneyId] = useState<number | null>(null);
  const [amountToAdd, setAmountToAdd] = useState("");

  const [formData, setFormData] = useState({
    nombre: "", objetivo: "", ahorrado: "0", icono: "Target", color: "blue", fecha_objetivo: ""
  });

  const [dialog, setDialog] = useState({ isOpen: false, title: "", msg: "", type: "info" as any, action: null as any });

  useEffect(() => {
    fetchData();
  }, []);

  async function fetchData() {
    try {
      setLoading(true);
      const { data, error } = await supabase.from('metas').select('*').order('fecha_objetivo', { ascending: true });
      if (error) throw error;
      setMetas(data || []);
    } catch (error) {
      console.error("Error cargando metas:", error);
    } finally {
      setLoading(false);
    }
  }

  // --- LOGICA DE FORMULARIO ---
  const handleSave = async () => {
      if (!formData.nombre || !formData.objetivo) return showDialog("info", "Faltan datos", "Ponle nombre y objetivo a tu meta.");
      
      try {
          const payload = {
              nombre: formData.nombre,
              objetivo: parseFloat(formData.objetivo),
              ahorrado: parseFloat(formData.ahorrado || "0"),
              icono: formData.icono,
              color: formData.color,
              fecha_objetivo: formData.fecha_objetivo || null
          };

          if (editingId) {
              await supabase.from('metas').update(payload).eq('id', editingId);
          } else {
              await supabase.from('metas').insert([payload]);
          }
          closeForm();
          fetchData();
      } catch (error) {
          showDialog("error", "Error", "No se pudo guardar la meta.");
      }
  };

  const deleteMeta = async (id: number) => {
      await supabase.from('metas').delete().eq('id', id);
      setMetas(metas.filter(m => m.id !== id));
      closeDialog();
  };

  // --- LOGICA AÑADIR DINERO ---
  const handleAddMoney = async () => {
      if (!addingMoneyId || !amountToAdd) return;
      try {
          const meta = metas.find(m => m.id === addingMoneyId);
          const nuevoSaldo = meta.ahorrado + parseFloat(amountToAdd);
          
          await supabase.from('metas').update({ ahorrado: nuevoSaldo }).eq('id', addingMoneyId);
          
          setAddingMoneyId(null);
          setAmountToAdd("");
          fetchData();
          
          if (nuevoSaldo >= meta.objetivo) {
              showDialog("success", "¡Felicidades! 🎉", `Has completado tu meta: ${meta.nombre}`);
          }

      } catch (error) {
          console.error(error);
      }
  };

  // --- UI HELPERS ---
  const showDialog = (type: "info"|"confirm"|"success"|"error", title: string, msg: string, action: any = null) => {
      setDialog({ isOpen: true, type, title, msg, action });
  };
  const closeDialog = () => setDialog({ ...dialog, isOpen: false });

  const openNew = () => {
      setEditingId(null);
      setFormData({ nombre: "", objetivo: "", ahorrado: "0", icono: "Target", color: "blue", fecha_objetivo: "" });
      setIsFormOpen(true);
  };

  const openEdit = (m: any) => {
      setEditingId(m.id);
      setFormData({
          nombre: m.nombre,
          objetivo: m.objetivo,
          ahorrado: m.ahorrado,
          icono: m.icono || "Target",
          color: m.color || "blue",
          fecha_objetivo: m.fecha_objetivo || ""
      });
      setIsFormOpen(true);
  };

  const closeForm = () => setIsFormOpen(false);

  // --- CÁLCULOS ---
  const totalAhorrado = metas.reduce((acc, m) => acc + m.ahorrado, 0);
  const totalObjetivo = metas.reduce((acc, m) => acc + m.objetivo, 0);

  // --- TEMAS Y CONFIG ---
  const getTheme = (colorName: string) => {
      const color = colorName || "blue";
      const themes: any = {
        blue: { bg: "bg-blue-50", text: "text-blue-600", bar: "bg-blue-500" },
        emerald: { bg: "bg-emerald-50", text: "text-emerald-600", bar: "bg-emerald-500" },
        purple: { bg: "bg-purple-50", text: "text-purple-600", bar: "bg-purple-500" },
        amber: { bg: "bg-amber-50", text: "text-amber-600", bar: "bg-amber-500" },
        rose: { bg: "bg-rose-50", text: "text-rose-600", bar: "bg-rose-500" },
        indigo: { bg: "bg-indigo-50", text: "text-indigo-600", bar: "bg-indigo-500" },
      };
      return themes[color] || themes.blue;
  };

  const iconsList = [
      { id: "PiggyBank", icon: PiggyBank }, { id: "Plane", icon: Plane }, { id: "Car", icon: Car },
      { id: "Home", icon: Home }, { id: "Laptop", icon: Laptop }, { id: "Smartphone", icon: Smartphone },
      { id: "Gift", icon: Gift }, { id: "Trophy", icon: Trophy }, { id: "Target", icon: Target },
  ];

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
       <DialogModal isOpen={dialog.isOpen} type={dialog.type} title={dialog.title} message={dialog.msg} onClose={closeDialog} onConfirm={dialog.action} />

       {/* HEADER */}
       <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            Metas de Ahorro <Trophy className="text-amber-500" />
          </h1>
          <p className="text-slate-500">Visualiza tus objetivos y hazlos realidad.</p>
        </div>
        <button onClick={openNew} className="flex items-center gap-2 bg-slate-900 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-black transition-all shadow-lg shadow-slate-300">
            <Plus size={20} /> Nueva Meta
        </button>
      </div>

      {/* KPI RESUMEN */}
      <div className="bg-gradient-to-r from-emerald-500 to-teal-600 p-8 rounded-3xl shadow-lg shadow-emerald-200 text-white flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
           <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
           <div className="relative z-10">
               <p className="text-emerald-100 font-bold uppercase text-xs tracking-widest mb-2">Ahorro Total Acumulado</p>
               <h2 className="text-6xl font-extrabold tracking-tight">
                   {totalAhorrado.toLocaleString('es-ES', { maximumFractionDigits: 0 })} <span className="text-3xl opacity-80">€</span>
               </h2>
           </div>
           <div className="relative z-10 text-right hidden md:block">
               <p className="text-emerald-100 text-sm font-medium">Objetivo Global</p>
               <p className="text-2xl font-bold opacity-90">{totalObjetivo.toLocaleString('es-ES')} €</p>
               <div className="w-32 h-2 bg-black/20 rounded-full mt-2 ml-auto overflow-hidden">
                   <div className="h-full bg-white/90" style={{ width: `${totalObjetivo > 0 ? (totalAhorrado/totalObjetivo)*100 : 0}%` }}></div>
               </div>
           </div>
      </div>

      {/* FORMULARIO FLOTANTE */}
      {isFormOpen && (
          <div className="bg-white p-6 rounded-3xl shadow-xl border border-slate-100 animate-in slide-in-from-top-4 mb-8">
              <h3 className="font-bold text-lg mb-4 text-slate-800">{editingId ? "Editar Meta" : "Nueva Meta"}</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="md:col-span-2">
                      <label className="text-xs font-bold text-slate-400 ml-1">NOMBRE</label>
                      <input type="text" placeholder="Ej: Viaje a Japón" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.nombre} onChange={e => setFormData({...formData, nombre: e.target.value})} />
                  </div>
                  <div>
                      <label className="text-xs font-bold text-slate-400 ml-1">OBJETIVO (€)</label>
                      <input type="number" placeholder="2000" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.objetivo} onChange={e => setFormData({...formData, objetivo: e.target.value})} />
                  </div>
                  <div>
                      <label className="text-xs font-bold text-slate-400 ml-1">FECHA LÍMITE (Opcional)</label>
                      <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={formData.fecha_objetivo} onChange={e => setFormData({...formData, fecha_objetivo: e.target.value})} />
                  </div>
                  
                  {/* SELECTOR ICONOS */}
                  <div className="md:col-span-2">
                      <label className="text-xs font-bold text-slate-400 ml-1">ICONO</label>
                      <div className="flex gap-2 overflow-x-auto pb-2">
                          {iconsList.map(ic => (
                              <button key={ic.id} onClick={() => setFormData({...formData, icono: ic.id})} className={`p-3 rounded-xl border transition-all ${formData.icono === ic.id ? 'bg-slate-800 text-white border-slate-800' : 'bg-white border-slate-200 hover:bg-slate-50'}`}>
                                  <ic.icon size={20} />
                              </button>
                          ))}
                      </div>
                  </div>

                  {/* SELECTOR COLOR */}
                  <div className="md:col-span-2">
                      <label className="text-xs font-bold text-slate-400 ml-1">COLOR</label>
                      <div className="flex gap-2">
                          {Object.keys(getTheme("")).map(key => {
                              // Generamos botones basados en las claves del tema
                              const colorKeys = ["blue", "emerald", "purple", "amber", "rose", "indigo"];
                              return colorKeys.map(c => {
                                  const t = getTheme(c);
                                  return (
                                    <button key={c} onClick={() => setFormData({...formData, color: c})} className={`w-10 h-10 rounded-full border-2 transition-all ${t.bg.replace('50', '500')} ${formData.color === c ? 'ring-2 ring-offset-2 ring-slate-400 border-white' : 'border-transparent opacity-50 hover:opacity-100'}`} />
                                  );
                              })[0]; // Hack sucio para el map, mejor usar lista
                          })}
                          {/* Lista manual de colores para el selector */}
                          {["blue", "emerald", "purple", "amber", "rose", "indigo"].map(c => (
                              <button key={c} onClick={() => setFormData({...formData, color: c})} className={`w-10 h-10 rounded-full border-2 transition-all ${getTheme(c).bar} ${formData.color === c ? 'ring-2 ring-offset-2 ring-slate-400 border-white' : 'border-transparent opacity-50 hover:opacity-100'}`} />
                          ))}
                      </div>
                  </div>
              </div>
              <div className="flex gap-3 mt-6">
                  <button onClick={handleSave} className="flex-1 bg-slate-900 text-white py-3 rounded-xl font-bold hover:bg-black">Guardar</button>
                  <button onClick={closeForm} className="px-6 bg-slate-100 text-slate-500 py-3 rounded-xl font-bold hover:bg-slate-200">Cancelar</button>
              </div>
          </div>
      )}

      {/* GRID DE METAS */}
      {metas.length === 0 && !loading ? (
         <div className="flex flex-col items-center justify-center py-20 text-slate-400 bg-white rounded-3xl border border-dashed border-slate-200">
             <Target size={48} className="mb-4 opacity-20" />
             <p className="font-medium text-lg">No tienes metas activas</p>
             <p className="text-sm max-w-md text-center mt-1">Crea una nueva meta para empezar a ahorrar.</p>
         </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-10">
            {loading ? <div className="col-span-full flex justify-center py-20"><Loader2 className="animate-spin text-slate-400"/></div> : 
            metas.map(meta => {
                const theme = getTheme(meta.color);
                // @ts-ignore
                const IconComp = LucideIcons[meta.icono] || Target;
                
                const percent = Math.min((meta.ahorrado / meta.objetivo) * 100, 100);
                const restante = meta.objetivo - meta.ahorrado;
                
                // Proyección
                let msgProyeccion = "¡Meta completada! 🎉";
                if (restante > 0 && meta.fecha_objetivo) {
                    const today = new Date();
                    const target = new Date(meta.fecha_objetivo);
                    const diffMonths = (target.getFullYear() - today.getFullYear()) * 12 + (target.getMonth() - today.getMonth());
                    if (diffMonths <= 0) msgProyeccion = "La fecha ha vencido ⏰";
                    else {
                        const perMonth = restante / diffMonths;
                        msgProyeccion = `Ahorra ${perMonth.toFixed(0)}€/mes para llegar`;
                    }
                } else if (restante > 0) {
                    msgProyeccion = "Sin fecha límite";
                }

                return (
                    <div key={meta.id} className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between group hover:shadow-xl hover:-translate-y-1 transition-all relative overflow-hidden">
                        
                        {/* Barra de progreso inferior */}
                        <div className={`absolute bottom-0 left-0 h-1.5 ${theme.bar}`} style={{ width: `${percent}%` }}></div>

                        <div className="flex justify-between items-start mb-6">
                            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center ${theme.bg} ${theme.text}`}>
                                <IconComp size={28} />
                            </div>
                            <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={() => openEdit(meta)} className="p-2 hover:bg-slate-50 text-slate-300 hover:text-blue-600 rounded-lg transition-colors"><Pencil size={18}/></button>
                                <button onClick={() => showDialog("confirm", "Eliminar Meta", "¿Borrar esta meta? El dinero ahorrado no se borrará de tus cuentas, solo el objetivo.", () => deleteMeta(meta.id))} className="p-2 hover:bg-red-50 text-slate-300 hover:text-red-500 rounded-lg transition-colors"><X size={18}/></button>
                            </div>
                        </div>

                        <div>
                            <div className="flex justify-between items-end mb-1">
                                <h3 className="font-bold text-xl text-slate-800">{meta.nombre}</h3>
                                <span className={`text-xs font-bold px-2 py-1 rounded-lg ${percent >= 100 ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                    {percent.toFixed(0)}%
                                </span>
                            </div>
                            <p className="text-xs text-slate-400 font-medium mb-4 flex items-center gap-1">
                                {meta.fecha_objetivo ? <><Calendar size={12}/> {new Date(meta.fecha_objetivo).toLocaleDateString()}</> : <Target size={12}/>} • {msgProyeccion}
                            </p>

                            <div className="flex items-baseline justify-between mb-4">
                                <span className="text-3xl font-extrabold text-slate-800">
                                    {meta.ahorrado.toLocaleString()}<span className="text-lg text-slate-400 font-medium">€</span>
                                </span>
                                <span className="text-sm font-medium text-slate-400">
                                    / {meta.objetivo.toLocaleString()}€
                                </span>
                            </div>
                            
                            {/* INPUT AÑADIR DINERO */}
                            {addingMoneyId === meta.id ? (
                                <div className="flex gap-2 animate-in fade-in slide-in-from-bottom-2">
                                    <input autoFocus type="number" placeholder="Cantidad..." className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-blue-500" value={amountToAdd} onChange={e => setAmountToAdd(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleAddMoney()} />
                                    <button onClick={handleAddMoney} className="bg-emerald-500 text-white p-2 rounded-xl hover:bg-emerald-600"><CheckCircle size={20}/></button>
                                    <button onClick={() => setAddingMoneyId(null)} className="bg-slate-100 text-slate-500 p-2 rounded-xl hover:bg-slate-200"><X size={20}/></button>
                                </div>
                            ) : (
                                <button 
                                    onClick={() => setAddingMoneyId(meta.id)}
                                    disabled={percent >= 100}
                                    className={`w-full py-3 rounded-xl font-bold flex items-center justify-center gap-2 transition-all ${percent >= 100 ? 'bg-emerald-50 text-emerald-600 cursor-default' : 'bg-slate-900 text-white hover:bg-black shadow-lg shadow-slate-200'}`}
                                >
                                    {percent >= 100 ? (
                                        <> <Trophy size={18} /> ¡Completado! </>
                                    ) : (
                                        <> <Plus size={18} /> Añadir Fondos </>
                                    )}
                                </button>
                            )}
                        </div>
                    </div>
                )
            })
            }
        </div>
      )}
    </div>
  );
}