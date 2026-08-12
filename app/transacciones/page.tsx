"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { formatearFecha } from "@/lib/utils"; 
import TransactionModal from "@/components/TransactionModal"; 
import DeleteModal from "@/components/DeleteModal"; 
import * as LucideIcons from "lucide-react"; 
import { Search, Plus, Loader2, Trash2, Pencil, Filter, Calendar, Download } from "lucide-react"; // <--- Añadido Download

const PAGE_SIZE = 20;

export default function Transacciones() {
  
  // --- ESTADOS DE DATOS ---
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);

  // --- ESTADO DE EXPORTACIÓN ---
  const [exporting, setExporting] = useState(false); // <--- Nuevo estado

  // --- DICCIONARIO DE CATEGORÍAS ---
  const [categoriesMap, setCategoriesMap] = useState<Record<string, any>>({});

  // --- ESTADOS DE FILTROS ---
  const [searchTerm, setSearchTerm] = useState(""); 
  const [filterType, setFilterType] = useState("all"); 

  // Fechas (Por defecto: Mes Actual)
  const date = new Date();
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);

  // --- ESTADOS DE MODALES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingTx, setEditingTx] = useState<any>(null);

  // --- INFINITE SCROLL OBSERVER ---
  const observer = useRef<IntersectionObserver | null>(null);
  
  const lastTransactionElementRef = useCallback((node: HTMLDivElement) => {
    if (loading) return;
    if (observer.current) observer.current.disconnect();
    
    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setPage(prevPage => prevPage + 1);
      }
    });
    
    if (node) observer.current.observe(node);
  }, [loading, hasMore]);

  // --- 1. CARGAR DICCIONARIO DE CATEGORÍAS ---
  useEffect(() => {
    async function fetchCats() {
      const { data } = await supabase.from('categorias').select('*');
      if (data) {
        const mapa: Record<string, any> = {};
        data.forEach(cat => {
            mapa[cat.nombre] = { icon: cat.icono, color: cat.color };
        });
        setCategoriesMap(mapa);
      }
    }
    fetchCats();
  }, []);

  // --- EFECTO: REINICIAR AL CAMBIAR FILTROS ---
  useEffect(() => {
    setPage(0);
    setTransactions([]);
    setHasMore(true);
    if(page === 0) fetchTransactions(0);
  }, [searchTerm, filterType, startDate, endDate]);

  // --- EFECTO: CARGAR MÁS PÁGINAS ---
  useEffect(() => {
    if (page > 0) fetchTransactions(page);
  }, [page]);

  // --- FUNCIÓN PRINCIPAL DE CARGA ---
  async function fetchTransactions(pageToLoad: number) {
    try {
      setLoading(true);
      
      const from = pageToLoad * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase
        .from('transacciones')
        .select('*') 
        .order('fecha', { ascending: false })
        .range(from, to);

      if (searchTerm) {
        query = query.or(`descripcion.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`);
      }
      if (filterType !== 'all') {
        query = query.eq('tipo', filterType);
      }
      if (startDate) query = query.gte('fecha', startDate);
      if (endDate) query = query.lte('fecha', endDate);

      const { data, error: supabaseError } = await query;

      if (supabaseError) throw supabaseError;

      if (data) {
        setTransactions(prev => {
           return pageToLoad === 0 ? data : [...prev, ...data];
        });
        if (data.length < PAGE_SIZE) setHasMore(false);
      }

    } catch (error: any) {
      console.error('Error cargando:', error);
    } finally {
      setLoading(false);
    }
  }

  // --- NUEVA FUNCIÓN: EXPORTAR A CSV ---
  const handleExportCSV = async () => {
    try {
      setExporting(true);
      
      // Pedimos TODAS las transacciones (sin paginación) para el backup
      // Nota: Podríamos aplicar los mismos filtros de arriba si quisieras exportar solo lo que ves,
      // pero por seguridad solemos exportar TODO el historial.
      const { data, error } = await supabase
        .from('transacciones')
        .select('*')
        .order('fecha', { ascending: false });

      if (error || !data) throw new Error("Error al obtener datos");

      const headers = ["ID", "Fecha", "Descripción", "Categoría", "Monto", "Tipo"];
      
      const csvRows = [
        headers.join(","), 
        ...data.map(row => {
            const cleanDesc = `"${row.descripcion?.replace(/"/g, '""') || ''}"`;
            const cleanCat = `"${row.categoria || ''}"`;
            return [
                row.id,
                row.fecha,
                cleanDesc,
                cleanCat,
                row.monto,
                row.tipo
            ].join(",");
        })
      ];

      const csvString = csvRows.join("\n");
      const blob = new Blob([csvString], { type: "text/csv" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.setAttribute("hidden", "");
      a.setAttribute("href", url);
      a.setAttribute("download", `transacciones_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);

    } catch (error) {
      alert("Hubo un error al exportar.");
    } finally {
      setExporting(false);
    }
  };

  // --- GESTIÓN DE MODALES ---
  const handleEdit = (tx: any) => {
    setEditingTx(tx);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingTx(null);
  };

  const openDeleteModal = (id: number) => setDeleteId(id);

  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      const { error } = await supabase.from('transacciones').delete().eq('id', deleteId);
      if (error) throw error;
      setTransactions(transactions.filter(tx => tx.id !== deleteId));
      setDeleteId(null); 
    } catch (error) {
      alert("Error al borrar.");
    } finally {
      setDeleting(false);
    }
  };

  const getCategoryVisuals = (catName: string) => {
    const catData = categoriesMap[catName];
    let IconName = "Tag";
    let colorName = "gray";

    if (catData) {
        IconName = catData.icon || "Tag";
        colorName = catData.color || "blue";
    }

    // @ts-ignore
    const IconComponent = LucideIcons[IconName] || LucideIcons.HelpCircle;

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
        gray: "bg-slate-100 text-slate-600",
    };

    return { icon: IconComponent, style: colors[colorName] || colors.gray };
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-6 relative">
      
      {isModalOpen && (
        <TransactionModal 
          isOpen={isModalOpen} 
          onClose={handleCloseModal} 
          onSuccess={() => {
              setPage(0);
              fetchTransactions(0);
          }} 
          transactionToEdit={editingTx} 
        />
      )}

      <DeleteModal isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={confirmDelete} loading={deleting} />

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Transacciones</h1>
          <p className="text-slate-500">
            Mostrando {transactions.length} movimientos
          </p>
        </div>
        
        <div className="flex gap-3">
            {/* BOTÓN EXPORTAR */}
            <button 
                onClick={handleExportCSV}
                disabled={exporting}
                className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
            >
                {exporting ? <Loader2 className="animate-spin" size={18}/> : <Download size={18} />}
                <span className="hidden sm:inline">Exportar CSV</span>
            </button>

            {/* BOTÓN NUEVO */}
            <button 
                onClick={() => setIsModalOpen(true)} 
                className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200 active:scale-95 transform"
            >
                <Plus size={20} />
                <span className="hidden sm:inline">Nuevo</span>
                <span className="sm:hidden">Crear</span>
            </button>
        </div>
      </div>

      {/* --- BARRA DE FILTROS --- */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-4 items-center">
        
        {/* BUSCADOR */}
        <div className="relative w-full lg:w-1/3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input 
            type="text" 
            placeholder="Buscar..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"
          />
        </div>

        {/* FECHAS */}
        <div className="flex items-center gap-2 w-full lg:w-auto bg-slate-50 p-1 rounded-xl border border-slate-200">
            <div className="flex items-center px-2 text-slate-400">
                <Calendar size={18} />
            </div>
            <input 
                type="date" 
                value={startDate} 
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent text-sm text-slate-700 outline-none font-medium"
            />
            <span className="text-slate-300">-</span>
            <input 
                type="date" 
                value={endDate} 
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent text-sm text-slate-700 outline-none font-medium"
            />
        </div>

        {/* TIPO */}
        <div className="flex gap-2 w-full lg:w-auto lg:ml-auto">
           <button onClick={() => setFilterType('all')} className={`flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filterType === 'all' ? 'bg-slate-800 text-white' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Todos</button>
           <button onClick={() => setFilterType('ingreso')} className={`flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filterType === 'ingreso' ? 'bg-green-100 text-green-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Ingresos</button>
           <button onClick={() => setFilterType('gasto')} className={`flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-colors ${filterType === 'gasto' ? 'bg-red-100 text-red-700' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>Gastos</button>
        </div>
      </div>

      {/* --- TABLA --- */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden min-h-[300px]">
        
        {transactions.length === 0 && !loading ? (
           <div className="flex flex-col items-center justify-center h-64 text-slate-400">
             <Filter size={40} className="mb-2 opacity-20" />
             <p>No se encontraron movimientos en estas fechas.</p>
             <button onClick={() => {setStartDate(""); setEndDate("")}} className="text-blue-600 text-sm mt-2 hover:underline">Borrar filtro de fechas</button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                  <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-b border-slate-100">
                    <th className="p-4 font-semibold w-32">Fecha</th>
                    <th className="p-4 font-semibold w-48">Categoría</th>
                    <th className="p-4 font-semibold">Descripción</th>
                    <th className="p-4 font-semibold text-right w-32">Monto</th>
                    <th className="p-4 font-semibold text-center w-24">Acciones</th>
                  </tr>
              </thead>
            <tbody className="divide-y divide-slate-100">
                {transactions.map((tx, index) => {
                  const visuals = getCategoryVisuals(tx.categoria || "General");
                  const IconComponent = visuals.icon;
                  
                  const isLastElement = index === transactions.length - 1;

                  return (
                    <tr 
                        key={`${tx.id}-${index}`} 
                        ref={isLastElement ? lastTransactionElementRef : null}
                        className="hover:bg-slate-50 transition-colors group"
                    >
                        <td className="p-4 text-slate-500 font-medium text-sm whitespace-nowrap capitalize">
                          {formatearFecha(tx.fecha)}
                        </td>
                        
                        <td className="p-4">
                            <div className="flex items-center gap-3">
                                <div className={`p-2.5 rounded-full ${visuals.style}`}>
                                    <IconComponent size={18} strokeWidth={2.5} />
                                </div>
                                <span className="font-semibold text-slate-700">
                                    {tx.categoria}
                                </span>
                            </div>
                        </td>

                        <td className="p-4 text-slate-600 font-medium">{tx.descripcion}</td>
                        
                        <td className={`p-4 text-right font-bold whitespace-nowrap ${tx.tipo === 'ingreso' ? 'text-green-600' : 'text-red-500'}`}>
                            {tx.tipo === 'ingreso' ? '+' : ''}{Number(tx.monto).toFixed(2)} €
                        </td>

                        <td className="p-4 text-center">
                            <div className="flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button onClick={() => handleEdit(tx)} className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                                  <Pencil size={18} />
                              </button>
                              <button onClick={() => openDeleteModal(tx.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                  <Trash2 size={18} />
                              </button>
                            </div>
                        </td>
                    </tr>
                  );
                })}
            </tbody>
            </table>
            
            {loading && (
                <div className="py-4 flex justify-center text-slate-400 bg-slate-50">
                    <Loader2 className="animate-spin" />
                </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}