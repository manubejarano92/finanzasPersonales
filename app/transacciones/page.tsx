"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { formatearFecha } from "@/lib/utils"; 
import TransactionModal from "@/components/TransactionModal"; 
import DeleteModal from "@/components/DeleteModal"; 
import ImportModal from "@/components/ImportModal";
import * as LucideIcons from "lucide-react"; 
import { Search, Plus, Loader2, Trash2, Pencil, Filter, Calendar, Download, Wallet, ArrowRightLeft, Tag, UploadCloud } from "lucide-react"; 

// 1. IMPORTAMOS LA MEMORIA GLOBAL
import { useGlobal } from "@/context/GlobalContext"; 

const PAGE_SIZE = 20;

export default function Transacciones() {
  
  // 2. EXTRAEMOS LOS DATOS GLOBALES
  const { cuentas, categorias, loadingGlobal, refreshGlobalData } = useGlobal();

  // --- ESTADOS DE DATOS ---
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(0);
  const [totalFiltered, setTotalFiltered] = useState(0);

  // --- EXPORTAR ---
  const [exporting, setExporting] = useState(false);

  // --- DICCIONARIOS ---
  const [categoriesMap, setCategoriesMap] = useState<Record<string, any>>({});
  const [categoriesList, setCategoriesList] = useState<any[]>([]);
  const [accountsMap, setAccountsMap] = useState<Record<number, string>>({});

  // --- FILTROS ---
  const [searchTerm, setSearchTerm] = useState(""); 
  const [filterType, setFilterType] = useState("all"); 
  const [filterCategory, setFilterCategory] = useState("all");

  // Fechas
  const date = new Date();
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1).toISOString().split('T')[0];
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).toISOString().split('T')[0];
  
  const [startDate, setStartDate] = useState(firstDay);
  const [endDate, setEndDate] = useState(lastDay);

  // --- MODALES ---
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [editingTx, setEditingTx] = useState<any>(null);

  // --- INFINITE SCROLL ---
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

  // 3. CONVERTIMOS LOS DATOS GLOBALES EN MAPAS RÁPIDOS
  useEffect(() => {
    if (categorias.length > 0) {
      setCategoriesList(categorias);
      const mapaCat: Record<string, any> = {};
      categorias.forEach(cat => { mapaCat[cat.nombre] = { icon: cat.icono, color: cat.color }; });
      setCategoriesMap(mapaCat);
    }
    if (cuentas.length > 0) {
      const mapaAcc: Record<number, string> = {};
      cuentas.forEach(acc => { mapaAcc[acc.id] = acc.nombre; });
      setAccountsMap(mapaAcc);
    }
  }, [categorias, cuentas]);

  useEffect(() => {
    setPage(0);
    setTransactions([]);
    setHasMore(true);
    calculateTotal();
    if(page === 0) fetchTransactions(0);
  }, [searchTerm, filterType, filterCategory, startDate, endDate]);

  useEffect(() => {
    if (page > 0) fetchTransactions(page);
  }, [page]);

  async function calculateTotal() {
      let query = supabase.from('transacciones').select('monto, tipo');
      if (searchTerm) query = query.or(`descripcion.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`);
      if (filterType !== 'all') {
        if (filterType === 'transferencia') query = query.like('tipo', 'transferencia%');
        else query = query.eq('tipo', filterType);
      }
      if (filterCategory !== 'all') query = query.eq('categoria', filterCategory);
      if (startDate) query = query.gte('fecha', startDate);
      if (endDate) query = query.lte('fecha', endDate);

      const { data } = await query;
      if (data) {
          const total = data.reduce((acc, curr) => {
              const esNegativo = curr.tipo === 'gasto' || curr.tipo === 'transferencia_salida';
              return acc + (esNegativo ? -Number(curr.monto) : Number(curr.monto));
          }, 0);
          setTotalFiltered(total);
      }
  }

  async function fetchTransactions(pageToLoad: number) {
    try {
      setLoading(true);
      const from = pageToLoad * PAGE_SIZE;
      const to = from + PAGE_SIZE - 1;

      let query = supabase.from('transacciones').select('*').order('fecha', { ascending: false }).range(from, to);

      if (searchTerm) query = query.or(`descripcion.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`);
      
      if (filterType !== 'all') {
        if (filterType === 'transferencia') query = query.like('tipo', 'transferencia%');
        else query = query.eq('tipo', filterType);
      }
      if (filterCategory !== 'all') query = query.eq('categoria', filterCategory);
      if (startDate) query = query.gte('fecha', startDate);
      if (endDate) query = query.lte('fecha', endDate);

      const { data, error } = await query;
      if (error) throw error;

      if (data) {
        setTransactions(prev => pageToLoad === 0 ? data : [...prev, ...data]);
        if (data.length < PAGE_SIZE) setHasMore(false);
      }
    } catch (error) {
      console.error('Error cargando:', error);
    } finally {
      setLoading(false);
    }
  }

  // --- ACTIONS ---
  const handleExportCSV = async () => {
    try {
      setExporting(true);
      let query = supabase.from('transacciones').select('*').order('fecha', { ascending: false });
      if (searchTerm) query = query.or(`descripcion.ilike.%${searchTerm}%,categoria.ilike.%${searchTerm}%`);
      if (filterType !== 'all') {
         if (filterType === 'transferencia') query = query.like('tipo', 'transferencia%');
         else query = query.eq('tipo', filterType);
      }
      if (filterCategory !== 'all') query = query.eq('categoria', filterCategory);
      if (startDate) query = query.gte('fecha', startDate);
      if (endDate) query = query.lte('fecha', endDate);

      const { data, error } = await query;
      if (error || !data) throw new Error("Error al obtener datos");

      const headers = ["ID", "Fecha", "Descripción", "Categoría", "Cuenta", "Monto", "Tipo"];
      const csvRows = [
        headers.join(","), 
        ...data.map(row => {
            const cleanDesc = `"${row.descripcion?.replace(/"/g, '""') || ''}"`;
            const cleanAcc = `"${accountsMap[row.cuenta_id] || 'General'}"`;
            return [row.id, row.fecha, cleanDesc, row.categoria, cleanAcc, row.monto, row.tipo].join(",");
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
    } catch (error) { alert("Error al exportar."); } finally { setExporting(false); }
  };

  const handleEdit = (tx: any) => { setEditingTx(tx); setIsModalOpen(true); };
  
  const openDeleteModal = (id: number) => setDeleteId(id); 
  
  const confirmDelete = async () => {
    if (!deleteId) return;
    try {
      setDeleting(true);
      await supabase.from('transacciones').delete().eq('id', deleteId);
      setTransactions(transactions.filter(tx => tx.id !== deleteId));
      setDeleteId(null); 
      calculateTotal();
    } catch (error) { alert("Error al borrar."); } finally { setDeleting(false); }
  };

  // --- VISUALS ---
  const getCategoryVisuals = (catName: string, tipo: string) => {
    if (tipo && tipo.includes('transferencia')) {
        return { icon: ArrowRightLeft, style: "bg-blue-50 text-blue-600" };
    }
    const catData = categoriesMap[catName];
    const IconName = catData?.icon || "Tag";
    const colorName = catData?.color || "blue";
    
    // @ts-ignore
    const IconComponent = LucideIcons[IconName] || LucideIcons.HelpCircle;
    const colors: any = {
        blue: "bg-blue-100 text-blue-600", green: "bg-green-100 text-green-600", red: "bg-red-100 text-red-600",
        orange: "bg-orange-100 text-orange-600", purple: "bg-purple-100 text-purple-600", emerald: "bg-emerald-100 text-emerald-600",
        amber: "bg-amber-100 text-amber-600", indigo: "bg-indigo-100 text-indigo-600", pink: "bg-pink-100 text-pink-600",
        slate: "bg-slate-100 text-slate-600", gray: "bg-slate-100 text-slate-600",
    };
    return { icon: IconComponent, style: colors[colorName] || colors.gray };
  };

  // --- AGRUPACIÓN POR FECHAS ---
  const groupedTransactions = transactions.reduce((groups, tx) => {
      const date = tx.fecha.split('T')[0];
      if (!groups[date]) groups[date] = [];
      groups[date].push(tx);
      return groups;
  }, {});

  if (loadingGlobal) {
    return <div className="p-8 min-h-screen flex items-center justify-center"><Loader2 className="animate-spin text-blue-600" size={40} /></div>;
  }

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-6 relative">
      
      {isModalOpen && <TransactionModal isOpen={isModalOpen} onClose={() => {setIsModalOpen(false); setEditingTx(null)}} onSuccess={() => {setPage(0); fetchTransactions(0); calculateTotal();}} transactionToEdit={editingTx} />}
      {isImportModalOpen && (
        <ImportModal 
          isOpen={isImportModalOpen} 
          onClose={() => setIsImportModalOpen(false)} 
          onSuccess={() => {
            setPage(0);
            fetchTransactions(0);
            calculateTotal();
            refreshGlobalData(); // Recargamos estados globales por si acaso
          }} 
        />
      )}
      <DeleteModal isOpen={!!deleteId} onClose={() => setDeleteId(null)} onConfirm={confirmDelete} loading={deleting} />

      {/* HEADER */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800">Transacciones</h1>
          <p className="text-slate-500">Historial de movimientos.</p>
        </div>
        
        <div className="flex gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
             <div className="hidden lg:flex items-center gap-2 bg-slate-100 text-slate-600 px-4 py-2.5 rounded-xl font-medium border border-slate-200 whitespace-nowrap">
                <span className="text-xs uppercase font-bold tracking-wider">Total Selección:</span>
                <span className={`font-bold ${totalFiltered >= 0 ? 'text-slate-800' : 'text-red-600'}`}>
                    {totalFiltered.toLocaleString('es-ES', {minimumFractionDigits: 2})} €
                </span>
            </div>

            <button onClick={handleExportCSV} disabled={exporting} className="flex items-center gap-2 bg-white text-slate-700 border border-slate-200 px-4 py-2.5 rounded-xl font-medium hover:bg-slate-50 transition-colors disabled:opacity-50 whitespace-nowrap">
                {exporting ? <Loader2 className="animate-spin" size={18}/> : <Download size={18} />}
                <span className="hidden sm:inline">Exportar</span>
            </button>
            
            <button onClick={() => setIsImportModalOpen(true)} className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-black transition-colors shadow-sm shadow-slate-200 whitespace-nowrap">
                <UploadCloud size={18} />
                <span className="hidden sm:inline">Importar</span>
            </button>

            <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl font-medium hover:bg-blue-700 transition-colors shadow-sm shadow-blue-200 active:scale-95 transform whitespace-nowrap">
                <Plus size={20} />
                <span className="hidden sm:inline">Nuevo</span>
            </button>
        </div>
      </div>

      {/* BARRA DE FILTROS */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex flex-col lg:flex-row gap-4 items-center">
        <div className="relative w-full lg:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input type="text" placeholder="Buscar..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700"/>
        </div>

        <div className="flex items-center gap-2 w-full lg:w-auto bg-slate-50 p-1 rounded-xl border border-slate-200 overflow-x-auto">
            <div className="flex items-center px-2 text-slate-400"><Calendar size={18} /></div>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="bg-transparent text-sm text-slate-700 outline-none font-medium"/>
            <span className="text-slate-300">-</span>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="bg-transparent text-sm text-slate-700 outline-none font-medium"/>
        </div>

        <div className="relative w-full lg:w-48">
            <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 text-slate-700 appearance-none cursor-pointer">
                <option value="all">Todas</option>
                {categoriesList.map(cat => <option key={cat.id} value={cat.nombre}>{cat.nombre}</option>)}
            </select>
        </div>

        <div className="flex gap-2 w-full lg:w-auto lg:ml-auto overflow-x-auto">
           {['all', 'ingreso', 'gasto'].map(type => (
               <button key={type} onClick={() => setFilterType(type)} className={`flex-1 px-4 py-2 rounded-xl text-sm font-medium transition-colors whitespace-nowrap ${filterType === type ? 'bg-blue-600 text-white shadow-md shadow-blue-200' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}>
                   {type === 'all' ? 'Todos' : type.charAt(0).toUpperCase() + type.slice(1)}
               </button>
           ))}
        </div>
      </div>

      {/* LISTA AGRUPADA POR FECHAS */}
      <div className="space-y-6">
        {transactions.length === 0 && !loading ? (
           <div className="flex flex-col items-center justify-center h-64 text-slate-400 bg-white rounded-2xl border border-dashed border-slate-200">
             <Filter size={40} className="mb-2 opacity-20" />
             <p>No se encontraron movimientos.</p>
             <button onClick={() => {setStartDate(""); setEndDate(""); setFilterType("all"); setFilterCategory("all")}} className="text-blue-600 text-sm mt-2 hover:underline">Limpiar filtros</button>
          </div>
        ) : (
          Object.keys(groupedTransactions).map((dateKey) => {
              const group = groupedTransactions[dateKey];
              return (
                  <div key={dateKey} className="animate-in fade-in slide-in-from-bottom-2 duration-500">
                      <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 ml-2 sticky top-0 bg-slate-50 py-2 z-10 w-fit">
                          {formatearFecha(dateKey)}
                      </h3>

                      <div className="bg-white rounded-2xl shadow-sm border border-slate-100 overflow-hidden divide-y divide-slate-50">
                          {group.map((tx: any, index: number) => {
                              const visuals = getCategoryVisuals(tx.categoria || "General", tx.tipo); 
                              const IconComponent = visuals.icon;
                              const accountName = accountsMap[tx.cuenta_id] || "General"; 
                              const isTransfer = tx.tipo && tx.tipo.includes('transferencia');
                              const isIngreso = tx.tipo === 'ingreso' || tx.tipo === 'transferencia_entrada';
                              
                              let amountClass = 'text-red-500';
                              if (isTransfer) amountClass = 'text-blue-600'; 
                              else if (isIngreso) amountClass = 'text-emerald-600';

                              const isLastGlobal = transactions[transactions.length - 1].id === tx.id;

                              return (
                                <div 
                                    key={tx.id} 
                                    ref={isLastGlobal ? lastTransactionElementRef : null}
                                    className="p-4 hover:bg-slate-50 transition-colors group flex items-center justify-between gap-4"
                                >
                                    <div className="flex items-center gap-4 flex-1 min-w-0">
                                        <div className={`w-10 h-10 md:w-12 md:h-12 rounded-full flex items-center justify-center flex-shrink-0 ${visuals.style}`}>
                                            <IconComponent size={20} strokeWidth={2.5} />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-bold text-slate-800 text-sm md:text-base truncate">{tx.descripcion}</p>
                                            <div className="flex items-center gap-2 text-xs md:text-sm text-slate-500">
                                                <span className="font-medium">{tx.categoria}</span>
                                                <span className="w-1 h-1 bg-slate-300 rounded-full"></span>
                                                <span className="truncate">{accountName}</span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-4">
                                        <div className={`text-right font-bold text-sm md:text-base whitespace-nowrap ${amountClass}`}>
                                            {isIngreso ? '+' : ''}{Number(tx.monto).toFixed(2)} €
                                        </div>
                                        
                                        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <button onClick={() => handleEdit(tx)} className="p-2 text-slate-300 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                                                <Pencil size={16} />
                                            </button>
                                            <button onClick={() => openDeleteModal(tx.id)} className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all">
                                                <Trash2 size={16} />
                                            </button>
                                        </div>
                                    </div>
                                </div>
                              );
                          })}
                      </div>
                  </div>
              );
          })
        )}
        
        {loading && (
            <div className="py-8 flex justify-center text-slate-400">
                <Loader2 className="animate-spin" />
            </div>
        )}
      </div>
    </div>
  );
}