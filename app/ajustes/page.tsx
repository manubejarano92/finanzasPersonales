"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase"; 
import * as LucideIcons from "lucide-react"; 
import { User, Bell, Shield, Moon, Save, LogOut, Mail, Tag, Plus, Trash2, Loader2, Check, Smartphone, DollarSign } from "lucide-react";

// --- CONFIGURACIÓN DE OPCIONES DE CATEGORÍAS ---
const AVAILABLE_ICONS = ["Tag", "Utensils", "Car", "ShoppingBag", "Zap", "Wallet", "Heart", "Smile", "Briefcase", "Plane", "Coffee", "Gift", "Home", "Smartphone", "Dumbbell"];
const AVAILABLE_COLORS = ["blue", "green", "red", "orange", "purple", "emerald", "amber", "indigo", "pink", "slate"];

const COLOR_BG_MAP: Record<string, string> = {
  blue: "bg-blue-500", green: "bg-green-500", red: "bg-red-500", orange: "bg-orange-500",
  purple: "bg-purple-500", emerald: "bg-emerald-500", amber: "bg-amber-500", indigo: "bg-indigo-500",
  pink: "bg-pink-500", slate: "bg-slate-500"
};

export default function Ajustes() {
  // Estados de Preferencias
  const [emailNotif, setEmailNotif] = useState(true);
  const [pushNotif, setPushNotif] = useState(false);

  // Estados de Categorías
  const [categorias, setCategorias] = useState<any[]>([]);
  const [loadingCats, setLoadingCats] = useState(true);
  
  // Estados del Formulario de Categorías
  const [newCat, setNewCat] = useState("");
  const [selectedIcon, setSelectedIcon] = useState("Tag");
  const [selectedColor, setSelectedColor] = useState("blue");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchCategorias();
  }, []);

  async function fetchCategorias() {
    try {
      setLoadingCats(true);
      const { data, error } = await supabase
        .from('categorias')
        .select('*')
        .order('nombre', { ascending: true });
      
      if (error) throw error;
      setCategorias(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setLoadingCats(false);
    }
  }

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.trim()) return;

    try {
      setAdding(true);
      const { error } = await supabase
        .from('categorias')
        .insert([{ 
            nombre: newCat.trim(),
            icono: selectedIcon,
            color: selectedColor
        }]);

      if (error) throw error;

      // Resetear formulario
      setNewCat("");
      setSelectedIcon("Tag");
      setSelectedColor("blue");
      fetchCategorias(); 

    } catch (error) {
      alert("Error al crear categoría.");
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm("¿Seguro? Si borras esta categoría, las transacciones antiguas podrían quedarse sin etiqueta.")) return;

    try {
      const { error } = await supabase
        .from('categorias')
        .delete()
        .eq('id', id);

      if (error) throw error;
      setCategorias(categorias.filter(c => c.id !== id));
    } catch (error) {
      alert("No se pudo borrar.");
    }
  };

  // Helper para visualizar estilos
  const getCategoryVisuals = (iconName: string, colorName: string) => {
    // @ts-ignore
    const IconComponent = LucideIcons[iconName] || LucideIcons.Tag;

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

  const previewVisuals = getCategoryVisuals(selectedIcon, selectedColor);
  const PreviewIcon = previewVisuals.icon;

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8">
      
      <div>
        <h1 className="text-3xl font-bold text-slate-800">Ajustes</h1>
        <p className="text-slate-500">Gestiona tu perfil, categorías y preferencias.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* COLUMNA IZQUIERDA (Menú Lateral + Perfil Rápido) */}
        <div className="space-y-6">
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 text-center">
                <div className="w-24 h-24 bg-blue-100 rounded-full mx-auto mb-4 flex items-center justify-center text-blue-600">
                    <User size={40} />
                </div>
                <h2 className="text-xl font-bold text-slate-800">Usuario Demo</h2>
                <p className="text-slate-500 text-sm mb-6">usuario@ejemplo.com</p>
                <button className="w-full py-2 px-4 border border-slate-200 rounded-xl text-slate-600 font-medium hover:bg-slate-50 transition-colors">
                    Cambiar Foto
                </button>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden">
                <div className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex items-center gap-3 text-slate-600">
                    <User size={18} />
                    <span>Mi Perfil</span>
                </div>
                <div className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex items-center gap-3 text-blue-600 font-medium bg-blue-50">
                    <Tag size={18} />
                    <span>Categorías</span>
                </div>
                <div className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex items-center gap-3 text-slate-600">
                    <Bell size={18} />
                    <span>Notificaciones</span>
                </div>
                <div className="p-4 border-b border-slate-50 hover:bg-slate-50 cursor-pointer flex items-center gap-3 text-slate-600">
                    <Shield size={18} />
                    <span>Seguridad</span>
                </div>
                 <div className="p-4 hover:bg-red-50 cursor-pointer flex items-center gap-3 text-red-500">
                    <LogOut size={18} />
                    <span>Cerrar Sesión</span>
                </div>
            </div>
        </div>

        {/* COLUMNA DERECHA (Contenido Principal) */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* SECCIÓN 1: INFORMACIÓN PERSONAL (RESTAURADA) */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                        <User size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Información Personal</h3>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Nombre Completo</label>
                        <input type="text" defaultValue="Usuario Demo" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Email</label>
                        <input type="email" defaultValue="usuario@ejemplo.com" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Teléfono</label>
                        <input type="tel" placeholder="+34 600 000 000" className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700" />
                    </div>
                    <div className="space-y-2">
                        <label className="text-sm font-medium text-slate-700">Moneda Principal</label>
                        <div className="relative">
                            <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                            <select className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 outline-none appearance-none">
                                <option>Euro (€)</option>
                                <option>Dólar ($)</option>
                                <option>Peso ($)</option>
                            </select>
                        </div>
                    </div>
                </div>

                <div className="mt-8 flex justify-end">
                    <button className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200">
                        <Save size={18} />
                        Guardar Cambios
                    </button>
                </div>
            </div>

            {/* SECCIÓN 2: GESTOR DE CATEGORÍAS (CON TU DISEÑO NUEVO) */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                            <Tag size={20} />
                        </div>
                        <h3 className="text-lg font-bold text-slate-800">Categorías de Gastos</h3>
                    </div>
                    <div className="text-xs text-slate-400 bg-slate-50 px-3 py-1 rounded-full border border-slate-100">
                        {categorias.length} activas
                    </div>
                </div>

                {/* FORMULARIO DE CREACIÓN */}
                <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 mb-8">
                    <h4 className="text-sm font-bold text-slate-700 mb-4 uppercase tracking-wide">Crear Nueva Categoría</h4>
                    
                    <form onSubmit={handleAddCategory} className="space-y-5">
                        
                        {/* Nombre y Vista Previa */}
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1">
                                <label className="block text-xs font-semibold text-slate-500 mb-1">NOMBRE</label>
                                <input 
                                    type="text" 
                                    placeholder="Ej: Gimnasio" 
                                    value={newCat}
                                    onChange={(e) => setNewCat(e.target.value)}
                                    className="w-full px-4 py-2 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
                                />
                            </div>
                            <div>
                                <label className="block text-xs font-semibold text-slate-500 mb-1 sm:text-center">VISTA PREVIA</label>
                                <div className={`px-4 py-2 rounded-xl border border-slate-200 bg-white flex items-center gap-3 shadow-sm min-w-[140px]`}>
                                    <div className={`p-1.5 rounded-lg ${previewVisuals.style}`}>
                                        <PreviewIcon size={18} />
                                    </div>
                                    <span className="font-medium text-slate-700 text-sm truncate max-w-[100px]">
                                        {newCat || "Nombre..."}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Selector de Color */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-2">ELIGE UN COLOR</label>
                            <div className="flex flex-wrap gap-2">
                                {AVAILABLE_COLORS.map(color => (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => setSelectedColor(color)}
                                        className={`w-8 h-8 rounded-full ${COLOR_BG_MAP[color]} transition-all flex items-center justify-center ${selectedColor === color ? 'ring-2 ring-offset-2 ring-slate-400 scale-110' : 'hover:scale-105 opacity-70 hover:opacity-100'}`}
                                    >
                                        {selectedColor === color && <Check size={14} className="text-white" />}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Selector de Icono */}
                        <div>
                            <label className="block text-xs font-semibold text-slate-500 mb-2">ELIGE UN ICONO</label>
                            <div className="flex flex-wrap gap-2">
                                {AVAILABLE_ICONS.map(iconName => {
                                    // @ts-ignore
                                    const Icon = LucideIcons[iconName] || LucideIcons.HelpCircle;
                                    const isSelected = selectedIcon === iconName;
                                    return (
                                        <button
                                            key={iconName}
                                            type="button"
                                            onClick={() => setSelectedIcon(iconName)}
                                            className={`p-2 rounded-lg transition-all border ${isSelected ? 'bg-blue-100 border-blue-300 text-blue-600' : 'bg-white border-slate-200 text-slate-400 hover:border-blue-300 hover:text-blue-500'}`}
                                        >
                                            <Icon size={20} />
                                        </button>
                                    )
                                })}
                            </div>
                        </div>

                        <button 
                            disabled={adding || !newCat}
                            className="w-full bg-slate-800 text-white py-3 rounded-xl font-bold hover:bg-slate-900 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                            {adding ? <Loader2 className="animate-spin" /> : <Plus size={20} />}
                            Crear Categoría
                        </button>
                    </form>
                </div>

                {/* LISTA DE CATEGORÍAS */}
                <h4 className="text-sm font-bold text-slate-700 mb-4 uppercase tracking-wide">Tus Categorías</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto pr-2 custom-scrollbar">
                    {loadingCats ? (
                       <p className="text-slate-400 text-sm col-span-2 text-center py-4">Cargando categorías...</p>
                    ) : (
                      categorias.map((cat) => {
                        const visual = getCategoryVisuals(cat.icono, cat.color);
                        const Icon = visual.icon;
                        
                        return (
                            <div key={cat.id} className="flex justify-between items-center p-3 bg-white border border-slate-100 rounded-xl group hover:shadow-md transition-all">
                              <div className="flex items-center gap-3">
                                  <div className={`p-2 rounded-lg ${visual.style}`}>
                                      <Icon size={18} />
                                  </div>
                                  <span className="font-medium text-slate-700">{cat.nombre}</span>
                              </div>
                              
                              <button 
                                onClick={() => handleDeleteCategory(cat.id)}
                                className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                                title="Borrar"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                        );
                      })
                    )}
                </div>
            </div>
            
            {/* SECCIÓN 3: PREFERENCIAS (RESTAURADA) */}
            <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                        <Bell size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Preferencias</h3>
                </div>

                <div className="space-y-6">
                    {/* Toggle Email */}
                    <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-100 rounded-full text-slate-600">
                                <Mail size={18} />
                            </div>
                            <div>
                                <p className="font-medium text-slate-800">Resumen Semanal por Email</p>
                                <p className="text-xs text-slate-500">Recibe un reporte de tus gastos cada lunes.</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setEmailNotif(!emailNotif)}
                            className={`w-12 h-6 rounded-full transition-colors relative ${emailNotif ? 'bg-blue-600' : 'bg-slate-300'}`}
                        >
                            <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${emailNotif ? 'left-7' : 'left-1'}`}></div>
                        </button>
                    </div>

                    {/* Toggle Dark Mode */}
                    <div className="flex items-center justify-between p-4 border border-slate-100 rounded-xl">
                        <div className="flex items-center gap-3">
                            <div className="p-2 bg-slate-100 rounded-full text-slate-600">
                                <Moon size={18} />
                            </div>
                            <div>
                                <p className="font-medium text-slate-800">Modo Oscuro</p>
                                <p className="text-xs text-slate-500">Cambia la apariencia de la aplicación.</p>
                            </div>
                        </div>
                        <button 
                            onClick={() => setPushNotif(!pushNotif)}
                            className={`w-12 h-6 rounded-full transition-colors relative ${pushNotif ? 'bg-blue-600' : 'bg-slate-300'}`}
                        >
                            <div className={`w-4 h-4 bg-white rounded-full absolute top-1 transition-transform ${pushNotif ? 'left-7' : 'left-1'}`}></div>
                        </button>
                    </div>
                </div>
            </div>

             {/* SECCIÓN 4: SEGURIDAD (RESTAURADA) */}
             <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <div className="flex items-center gap-3 mb-6">
                    <div className="p-2 bg-red-50 text-red-600 rounded-lg">
                        <Shield size={20} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">Seguridad</h3>
                </div>
                
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                    <div>
                        <p className="font-medium text-slate-800">Contraseña</p>
                        <p className="text-sm text-slate-500">Se recomienda cambiarla cada 3 meses.</p>
                    </div>
                    <button className="px-4 py-2 border border-slate-200 rounded-lg text-slate-600 font-medium hover:bg-slate-50 transition-colors w-full sm:w-auto">
                        Cambiar Contraseña
                    </button>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
}