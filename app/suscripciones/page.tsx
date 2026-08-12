"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase"; 
import * as LucideIcons from "lucide-react"; 
import { Plus, Power, Loader2, Zap, Clock, Pencil, X, PlayCircle, Trash2, Dumbbell, Car, Smartphone, Wifi, Tv, ShoppingCart, Music, Home, CreditCard, Calendar } from "lucide-react";
import DialogModal from "@/components/DialogModal";

// --- COMPONENTE DE LOGO BLINDADO ---
const BrandLogo = ({ name, brandData }: { name: string, brandData: any }) => {
    const [imgError, setImgError] = useState(false);
    const Icon = brandData.icon || Zap; 

    if (brandData.image && !imgError) {
        return (
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center relative overflow-hidden bg-white shadow-sm border border-slate-100`}>
                <div className={`absolute inset-0 opacity-10 ${brandData.bg}`}></div>
                <img 
                    src={brandData.image} 
                    alt={name} 
                    className="w-7 h-7 object-contain z-10"
                    onError={() => setImgError(true)} 
                />
            </div>
        );
    }

    return (
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${brandData.bg} ${brandData.text}`}>
            <Icon size={24} strokeWidth={2.5} />
        </div>
    );
};

export default function Suscripciones() {
  
  const [subs, setSubs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoriesMap, setCategoriesMap] = useState<Record<string, any>>({});
  const [processing, setProcessing] = useState(false);
  const [catList, setCatList] = useState<any[]>([]);

  // Estados UI
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [dialogConfig, setDialogConfig] = useState({
    isOpen: false,
    type: "info" as "info" | "confirm" | "success" | "error",
    title: "",
    message: "",
    action: null as (() => void) | null 
  });

  const [newSub, setNewSub] = useState({
    nombre: "", monto: "", dia_pago: "1", mes_pago: "1", frecuencia: "mensual", categoria: ""
  });
  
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
        cats.forEach(c => { catMap[c.nombre] = { icon: c.icono, color: c.color }; });
      }
      setCategoriesMap(catMap);
      const { data, error } = await supabase.from('suscripciones').select('*');
      if (error) throw error;
      setSubs(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  // --- HELPERS ---
  const showDialog = (type: "info"|"confirm"|"success"|"error", title: string, message: string, action: (() => void) | null = null) => {
      setDialogConfig({ isOpen: true, type, title, message, action });
  };
  const closeDialog = () => setDialogConfig({ ...dialogConfig, isOpen: false });

  // --- PROCESAR MES (AHORA CON CUENTA PRINCIPAL) ---
  const requestProcessMonth = () => showDialog("confirm", "Procesar Mes Actual", "¿Generar gastos para este mes en tu cuenta principal?", executeProcessMonth);
  
  const executeProcessMonth = async () => {
    setProcessing(true);
    closeDialog();
    try {
        // 1. BUSCAR LA CUENTA PRINCIPAL (O LA PRIMERA QUE EXISTA)
        let targetAccountId = null;
        const { data: accounts } = await supabase.from('cuentas').select('id, nombre').order('id');
        
        if (accounts && accounts.length > 0) {
            // Buscamos una que se llame "Principal" o "General", si no, la primera
            const principal = accounts.find(acc => 
                acc.nombre.toLowerCase().includes('principal') || 
                acc.nombre.toLowerCase().includes('general')
            );
            targetAccountId = principal ? principal.id : accounts[0].id;
        } else {
            showDialog("error", "Sin Cuentas", "Necesitas crear al menos una cuenta para procesar gastos.");
            setProcessing(false);
            return;
        }

        // 2. PROCESAR FECHAS
        const today = new Date();
        const currentMonth = today.getMonth(); 
        const currentYear = today.getFullYear();
        const firstDay = new Date(currentYear, currentMonth, 1).toISOString();
        const lastDay = new Date(currentYear, currentMonth + 1, 0).toISOString();

        const { data: existingTx } = await supabase.from('transacciones').select('descripcion').gte('fecha', firstDay).lte('fecha', lastDay);
        const existingNames = existingTx?.map(t => t.descripcion) || [];
        let createdCount = 0;

        for (const sub of subs) {
            if (!sub.activo) continue;
            if (sub.frecuencia === 'anual' && sub.mes_pago !== (currentMonth + 1)) continue; 
            if (existingNames.includes(sub.nombre)) continue;
            
            let dayToPay = sub.dia_pago;
            const maxDays = new Date(currentYear, currentMonth + 1, 0).getDate();
            if (dayToPay > maxDays) dayToPay = maxDays;
            
            const txDate = new Date(currentYear, currentMonth, dayToPay);
            const dateString = new Date(txDate.getTime() - (txDate.getTimezoneOffset() * 60000)).toISOString().split('T')[0];
            
            // 3. INSERTAR CON CUENTA_ID
            await supabase.from('transacciones').insert([{ 
                descripcion: sub.nombre, 
                monto: sub.monto, 
                tipo: 'gasto', 
                categoria: sub.categoria, 
                fecha: dateString,
                cuenta_id: targetAccountId // <--- AQUÍ ESTÁ LA MAGIA
            }]);
            createdCount++;
        }
        showDialog("success", createdCount > 0 ? "¡Procesado!" : "Todo al día", createdCount > 0 ? `Se han generado ${createdCount} gastos nuevos en tu cuenta principal.` : "No había suscripciones pendientes.");
    } catch (error) { 
        showDialog("error", "Error", "Ocurrió un error al procesar."); 
    } finally { 
        setProcessing(false); 
    }
  };

  // --- CRUD ---
  const requestDelete = (id: number) => showDialog("confirm", "¿Eliminar?", "Se borrará permanentemente.", () => executeDelete(id));
  const executeDelete = async (id: number) => { await supabase.from('suscripciones').delete().eq('id', id); setSubs(subs.filter(s => s.id !== id)); closeDialog(); };
  const handleSave = async () => {
    if (!newSub.nombre || !newSub.monto || !newSub.dia_pago) return showDialog("info", "Faltan datos", "Rellena todos los campos.");
    try {
        const catFinal = newSub.categoria || (catList.length > 0 ? catList[0].nombre : "General");
        const payload = { nombre: newSub.nombre, monto: parseFloat(newSub.monto), dia_pago: parseInt(newSub.dia_pago), mes_pago: newSub.frecuencia === 'anual' ? parseInt(newSub.mes_pago) : null, frecuencia: newSub.frecuencia, categoria: catFinal, activo: true };
        if (editingId) await supabase.from('suscripciones').update(payload).eq('id', editingId);
        else await supabase.from('suscripciones').insert([payload]);
        closeForm(); fetchData();
    } catch (error: any) { showDialog("error", "Error", error.message); }
  };

  // --- UI ACTIONS ---
  const openNewForm = () => { setEditingId(null); setNewSub({ nombre: "", monto: "", dia_pago: "1", mes_pago: "1", frecuencia: "mensual", categoria: "" }); setIsFormOpen(true); };
  const handleEdit = (sub: any) => { setEditingId(sub.id); setNewSub({ nombre: sub.nombre, monto: sub.monto.toString(), dia_pago: sub.dia_pago.toString(), mes_pago: sub.mes_pago ? sub.mes_pago.toString() : "1", frecuencia: sub.frecuencia || "mensual", categoria: sub.categoria || "" }); setIsFormOpen(true); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const closeForm = () => { setIsFormOpen(false); setEditingId(null); };
  const toggleActive = async (sub: any) => { await supabase.from('suscripciones').update({ activo: !sub.activo }).eq('id', sub.id); setSubs(subs.map(s => s.id === sub.id ? { ...s, activo: !s.activo } : s)); };

  // --- ESTILOS DE MARCA ---
  const getBrandData = (name: string, category: string) => {
      const lowerName = name.toLowerCase();
      
      if (lowerName.includes('netflix')) return { bg: 'bg-red-50', text: 'text-red-600', image: 'https://cdn.simpleicons.org/netflix/E50914', icon: Tv };
      if (lowerName.includes('spotify')) return { bg: 'bg-green-50', text: 'text-green-600', image: 'https://cdn.simpleicons.org/spotify/1DB954', icon: Music };
      if (lowerName.includes('amazon') || lowerName.includes('prime')) return { bg: 'bg-orange-50', text: 'text-orange-600', image: 'https://cdn.simpleicons.org/amazon/FF9900', icon: ShoppingCart };
      if (lowerName.includes('hbo') || lowerName.includes('max')) return { bg: 'bg-purple-50', text: 'text-purple-600', image: 'https://cdn.simpleicons.org/hbo/991EEB', icon: Tv };
      if (lowerName.includes('disney')) return { bg: 'bg-blue-50', text: 'text-blue-600', image: 'https://cdn.simpleicons.org/disneyplus/113CCF', icon: Tv };
      if (lowerName.includes('apple') || lowerName.includes('icloud')) return { bg: 'bg-slate-100', text: 'text-slate-800', image: 'https://cdn.simpleicons.org/apple/000000', icon: Smartphone };
      if (lowerName.includes('youtube')) return { bg: 'bg-red-50', text: 'text-red-600', image: 'https://cdn.simpleicons.org/youtube/FF0000', icon: Tv };
      if (lowerName.includes('uber')) return { bg: 'bg-green-50', text: 'text-green-600', image: 'https://cdn.simpleicons.org/ubereats/06C167', icon: Car };
      if (lowerName.includes('glovo')) return { bg: 'bg-yellow-50', text: 'text-yellow-600', image: 'https://cdn.simpleicons.org/glovo/FFC244', icon: Car };
      if (lowerName.includes('google')) return { bg: 'bg-blue-50', text: 'text-blue-600', image: 'https://cdn.simpleicons.org/google/4285F4', icon: Smartphone };
      if (lowerName.includes('movistar')) return { bg: 'bg-blue-50', text: 'text-blue-800', image: 'https://cdn.simpleicons.org/movistar/019DF4', icon: Wifi };
      
      // Genéricos
      if (lowerName.includes('gym') || lowerName.includes('gimnasio') || lowerName.includes('fit')) return { bg: 'bg-slate-800', text: 'text-white', icon: Dumbbell };
      if (lowerName.includes('coche') || lowerName.includes('seguro') || lowerName.includes('garaje')) return { bg: 'bg-red-100', text: 'text-red-600', icon: Car };
      if (lowerName.includes('internet') || lowerName.includes('fibra')) return { bg: 'bg-cyan-100', text: 'text-cyan-600', icon: Wifi };
      if (lowerName.includes('movil') || lowerName.includes('telefono')) return { bg: 'bg-indigo-100', text: 'text-indigo-600', icon: Smartphone };

      // Fallback
      const catData = categoriesMap[category];
      const IconName = catData?.icon || "Zap";
      // @ts-ignore
      const IconComponent = LucideIcons[IconName] || Zap;
      const colorName = catData?.color || "slate";
      
      const colors: any = { 
          blue: { bg: "bg-blue-100", text: "text-blue-600" },
          green: { bg: "bg-emerald-100", text: "text-emerald-600" },
          red: { bg: "bg-red-100", text: "text-red-600" },
          orange: { bg: "bg-orange-100", text: "text-orange-600" },
          purple: { bg: "bg-purple-100", text: "text-purple-600" },
          slate: { bg: "bg-slate-100", text: "text-slate-600" }
      };
      
      const theme = colors[colorName] || colors.slate;
      return { bg: theme.bg, text: theme.text, icon: IconComponent };
  };

  const monthlyCostProrated = subs.filter(s => s.activo).reduce((acc, curr) => acc + (curr.frecuencia === 'anual' ? curr.monto / 12 : curr.monto), 0);
  const todayDay = new Date().getDate();
  const sortedSubs = [...subs].sort((a, b) => {
      if (a.activo !== b.activo) return a.activo ? -1 : 1;
      const distA = a.dia_pago >= todayDay ? a.dia_pago - todayDay : (30 - todayDay) + a.dia_pago;
      const distB = b.dia_pago >= todayDay ? b.dia_pago - todayDay : (30 - todayDay) + b.dia_pago;
      return distA - distB;
  });

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8 relative">
      <DialogModal isOpen={dialogConfig.isOpen} type={dialogConfig.type} title={dialogConfig.title} message={dialogConfig.message} onClose={closeDialog} onConfirm={dialogConfig.action || undefined} />

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div><h1 className="text-3xl font-bold text-slate-800">Suscripciones</h1><p className="text-slate-500">Control de gastos recurrentes.</p></div>
        <div className="flex gap-2">
             <button onClick={requestProcessMonth} disabled={processing} className="flex items-center gap-2 bg-white border border-slate-200 text-slate-700 px-4 py-2 rounded-xl font-bold text-sm hover:bg-slate-50 transition-colors shadow-sm disabled:opacity-50">{processing ? <Loader2 className="animate-spin" size={16}/> : <PlayCircle size={16} />}<span>Procesar Mes</span></button>
             <button onClick={isFormOpen ? closeForm : openNewForm} className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-sm transition-colors shadow-sm ${isFormOpen ? 'bg-slate-200 text-slate-600' : 'bg-blue-600 text-white hover:bg-blue-700'}`}>{isFormOpen ? <X size={16}/> : <Plus size={16}/>}<span>{isFormOpen ? 'Cancelar' : 'Añadir'}</span></button>
        </div>
      </div>

      {/* KPI AZUL */}
      <div className="bg-blue-600 p-8 rounded-3xl shadow-lg shadow-blue-200 text-white flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
          <div className="relative z-10">
              <p className="text-blue-100 font-bold uppercase text-xs tracking-widest mb-2">Total Fijo Mensual</p>
              <h2 className="text-6xl font-extrabold tracking-tight flex items-baseline gap-2">
                {monthlyCostProrated.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} 
                <span className="text-3xl text-blue-200 font-medium">€</span>
              </h2>
          </div>
          <div className="text-right hidden md:block relative z-10 bg-white/10 p-4 rounded-xl backdrop-blur-sm border border-white/10">
              <p className="text-xs text-blue-100 uppercase tracking-wider mb-1">Proyección Anual</p>
              <p className="text-2xl font-bold">{(monthlyCostProrated * 12).toLocaleString('es-ES', { maximumFractionDigits: 0 })} € <span className="text-sm font-normal opacity-70">/ año</span></p>
          </div>
      </div>

      {/* FORMULARIO */}
      {isFormOpen && (
        <div className="bg-white p-6 rounded-3xl shadow-xl border border-blue-100 animate-in slide-in-from-top-4 mb-8">
            <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">{editingId ? "Editar" : "Nueva Suscripción"}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
                <div className="lg:col-span-1"><label className="text-xs font-bold text-slate-500 ml-1">NOMBRE</label><input type="text" placeholder="Ej: Netflix" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={newSub.nombre} onChange={e => setNewSub({...newSub, nombre: e.target.value})}/></div>
                <div className="lg:col-span-1"><label className="text-xs font-bold text-slate-500 ml-1">PRECIO (€)</label><input type="number" placeholder="0.00" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={newSub.monto} onChange={e => setNewSub({...newSub, monto: e.target.value})}/></div>
                <div className="lg:col-span-1"><label className="text-xs font-bold text-slate-500 ml-1">{newSub.frecuencia === 'anual' ? 'FECHA COBRO' : 'DÍA DEL MES'}</label><div className="flex gap-2"><input type="number" min="1" max="31" placeholder="Día" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500" value={newSub.dia_pago} onChange={e => setNewSub({...newSub, dia_pago: e.target.value})}/>{newSub.frecuencia === 'anual' && (<select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" value={newSub.mes_pago} onChange={e => setNewSub({...newSub, mes_pago: e.target.value})}>{meses.map((m, i) => <option key={i} value={i+1}>{m}</option>)}</select>)}</div></div>
                <div className="lg:col-span-1"><label className="text-xs font-bold text-slate-500 ml-1">CATEGORÍA</label><select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" value={newSub.categoria} onChange={e => setNewSub({...newSub, categoria: e.target.value})}>{catList.map(c => <option key={c.id} value={c.nombre}>{c.nombre}</option>)}</select></div>
                <div className="lg:col-span-1"><label className="text-xs font-bold text-slate-500 ml-1">FRECUENCIA</label><select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" value={newSub.frecuencia} onChange={e => setNewSub({...newSub, frecuencia: e.target.value})}> <option value="mensual">Mensual</option><option value="anual">Anual</option></select></div>
            </div>
            <button onClick={handleSave} className="mt-6 w-full bg-blue-600 text-white py-3 rounded-xl font-bold hover:bg-blue-700 transition-colors shadow-lg shadow-blue-200">{editingId ? "Actualizar" : "Guardar"}</button>
        </div>
      )}

      {/* GRID DE TARJETAS LIMPIAS (SIN LÍNEAS) */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 pb-10">
        {loading ? <div className="col-span-full py-10 flex justify-center"><Loader2 className="animate-spin text-slate-400" /></div> : 
         sortedSubs.map((sub) => {
            const brand = getBrandData(sub.nombre, sub.categoria);
            const isNextMonth = sub.dia_pago < todayDay;
            const isAnnual = sub.frecuencia === 'anual';
            
            // Textos de fecha
            const paymentText = isAnnual ? `${sub.dia_pago} ${meses[sub.mes_pago - 1]}` : `Día ${sub.dia_pago}`;
            
            // CÁLCULO DE DOBLE PRECIO
            const mainPrice = sub.monto;
            const secondaryPrice = isAnnual ? (sub.monto / 12) : (sub.monto * 12);
            const secondaryLabel = isAnnual ? "€ / mes" : "€ / año";

            return (
                <div key={sub.id} className={`group relative bg-white rounded-3xl p-6 shadow-sm flex flex-col justify-between transition-all hover:shadow-xl hover:-translate-y-1 border border-slate-100 ${!sub.activo ? 'opacity-60 grayscale' : ''}`}>
                    
                    {/* ACCIONES HOVER */}
                    <div className="absolute top-4 right-4 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-10 bg-white/90 p-1 rounded-lg shadow-sm border border-slate-100">
                        <button onClick={() => toggleActive(sub)} className="p-1.5 hover:bg-slate-100 rounded-md text-slate-500"><Power size={16}/></button>
                        <button onClick={() => handleEdit(sub)} className="p-1.5 hover:bg-blue-50 rounded-md text-blue-500"><Pencil size={16}/></button>
                        <button onClick={() => requestDelete(sub.id)} className="p-1.5 hover:bg-red-50 rounded-md text-red-500"><Trash2 size={16}/></button>
                    </div>

                    <div className="flex items-start justify-between mb-2">
                        <BrandLogo name={sub.nombre} brandData={brand} />
                        
                        {/* BLOQUE DE PRECIOS */}
                        <div className="text-right">
                            <p className="text-2xl font-extrabold text-slate-800 leading-none">
                                {mainPrice}<span className="text-xs font-bold ml-0.5">€</span>
                            </p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide mt-1">
                                {sub.frecuencia}
                            </p>
                        </div>
                    </div>

                    <div className="mt-2">
                        <h3 className="font-bold text-lg text-slate-800 leading-tight mb-1 truncate">{sub.nombre}</h3>
                        
                        {/* PRECIO SECUNDARIO (EL CÁLCULO) */}
                        <p className="text-xs text-slate-400 font-medium mb-4 flex items-center gap-1">
                            Equivale a: <span className="font-bold text-slate-500">{secondaryPrice.toFixed(2)} {secondaryLabel}</span>
                        </p>
                        
                        {/* FOOTER */}
                        <div className={`pt-4 border-t border-slate-50 flex items-center justify-between text-xs font-bold ${isNextMonth ? 'text-slate-400' : 'text-blue-600'}`}>
                            <div className="flex items-center gap-1.5"><Clock size={14} /><span>{isNextMonth ? 'Próximo mes:' : 'Próximo pago:'}</span></div>
                            <span className={`px-2 py-1 rounded-md ${isNextMonth ? 'bg-slate-100 text-slate-500' : 'bg-blue-50 text-blue-700'}`}>{paymentText}</span>
                        </div>
                    </div>
                </div>
            )
         })
        }
        
        {!loading && (
            <button onClick={openNewForm} className="min-h-[200px] rounded-3xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center gap-3 text-slate-400 hover:border-blue-400 hover:text-blue-500 hover:bg-blue-50/50 transition-all group">
                <div className="p-3 bg-slate-50 rounded-full group-hover:bg-blue-100 transition-colors"><Plus size={24} /></div>
                <span className="font-bold text-sm">Añadir Nueva</span>
            </button>
        )}
      </div>
    </div>
  );
}