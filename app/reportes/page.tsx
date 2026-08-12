"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer 
} from 'recharts';
import { Calendar, TrendingUp, TrendingDown, PiggyBank, Loader2 } from "lucide-react";

export default function Reportes() {
  
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<any[]>([]);
  const [anualSummary, setAnualSummary] = useState({
    ingresos: 0,
    gastos: 0,
    ahorro: 0,
    tasaAhorro: 0
  });

  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    fetchData();
  }, [selectedYear]);

  async function fetchData() {
    try {
      setLoading(true);
      
      // 1. AISLAMOS LA CUENTA BBVA PARA LOS REPORTES
      const { data: cuentasData } = await supabase.from('cuentas').select('*');
      const cuentaBBVA = cuentasData?.find(c => c.nombre.toLowerCase().includes('bbva'));
      const bbvaId = cuentaBBVA ? cuentaBBVA.id : null;

      const { data: txs, error } = await supabase.from('transacciones').select('*');
      if (error) throw error;

      const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      const chartData = meses.map(name => ({ name, ingresos: 0, gastos: 0 }));

      let totalIngresos = 0;
      let totalGastos = 0;

      txs?.forEach((tx) => {
        // --- FILTRO MAESTRO: SOLO CUENTA BBVA ---
        const esCuentaValida = bbvaId ? tx.cuenta_id === bbvaId : true;

        if (esCuentaValida) {
            const dateString = tx.fecha.split('T')[0]; 
            const [txYearStr, txMonthStr] = dateString.split('-');
            const txYear = parseInt(txYearStr, 10);
            const mesIndex = parseInt(txMonthStr, 10) - 1; 
            
            if (txYear === selectedYear) {
                const monto = Math.abs(Number(tx.monto));
                const tipo = tx.tipo ? tx.tipo.toLowerCase().trim() : 'gasto';

                // Solo sumamos ingresos y gastos puros de la cuenta BBVA
                if (tipo === 'ingreso') {
                    chartData[mesIndex].ingresos += monto;
                    totalIngresos += monto;
                } else if (tipo === 'gasto') {
                    chartData[mesIndex].gastos += monto;
                    totalGastos += monto;
                }
            }
        }
      });

      const ahorro = totalIngresos - totalGastos;
      const tasaAhorro = totalIngresos > 0 ? Math.round((ahorro / totalIngresos) * 100) : 0;

      setData(chartData);
      setAnualSummary({
        ingresos: totalIngresos,
        gastos: totalGastos,
        ahorro,
        tasaAhorro
      });

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8">
      
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">Reportes Anuales 📊</h1>
          <p className="text-slate-500">Perspectiva basada en tu cuenta principal (BBVA).</p>
        </div>
        
        <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-200 flex items-center gap-2 px-3">
            <Calendar size={18} className="text-slate-400" />
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-transparent text-slate-700 font-bold py-2 outline-none cursor-pointer hover:bg-slate-50 rounded-lg">
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
        </div>
      </div>

      {loading ? (
        <div className="h-[500px] flex flex-col items-center justify-center text-slate-400 bg-white rounded-2xl border border-slate-100">
            <Loader2 className="animate-spin mb-2" size={32} /> 
            <p>Calculando análisis...</p>
        </div>
      ) : (
        <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><TrendingUp size={20}/></div>
                        <span className="text-slate-500 font-medium">Ingresado en {selectedYear}</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{anualSummary.ingresos.toLocaleString('es-ES', {minimumFractionDigits: 0, maximumFractionDigits: 0})} €</h2>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-100 text-red-600 rounded-lg"><TrendingDown size={20}/></div>
                        <span className="text-slate-500 font-medium">Gastado en {selectedYear}</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{anualSummary.gastos.toLocaleString('es-ES', {minimumFractionDigits: 0, maximumFractionDigits: 0})} €</h2>
                </div>

                <div className={`p-6 rounded-2xl shadow-lg text-white ${anualSummary.ahorro >= 0 ? 'bg-blue-600 shadow-blue-200' : 'bg-red-500 shadow-red-200'}`}>
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-white bg-opacity-20 text-white rounded-lg"><PiggyBank size={20}/></div>
                        <span className="font-medium">{anualSummary.ahorro >= 0 ? 'Ahorro Neto' : 'Déficit Neto'}</span>
                    </div>
                    <h2 className="text-3xl font-bold">{anualSummary.ahorro.toLocaleString('es-ES', {minimumFractionDigits: 0, maximumFractionDigits: 0})} €</h2>
                    <p className="text-sm mt-1 opacity-90">{anualSummary.tasaAhorro >= 0 ? `Has ahorrado un ${anualSummary.tasaAhorro}% este año` : `Has gastado un ${Math.abs(anualSummary.tasaAhorro)}% más de lo ingresado`}</p>
                </div>
            </div>

            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-[500px] flex flex-col">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Comparativa Mensual</h3>
                <div className="flex-1 w-full min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data} margin={{ top: 20, right: 30, left: 20, bottom: 5 }} barSize={30}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12, fontWeight: 500 }} dy={10} />
                            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(value) => value >= 1000 ? `${(value/1000).toFixed(1)}k` : value} />
                            <Tooltip cursor={{fill: '#f8fafc'}} contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} formatter={(value: any) => [`${Number(value || 0).toLocaleString('es-ES')} €`]} labelStyle={{ color: '#0f172a', fontWeight: 'bold', marginBottom: '4px' }} />
                            <Legend verticalAlign="top" height={36} iconType="circle" wrapperStyle={{ paddingBottom: '20px' }} />
                            <Bar name="Ingresos" dataKey="ingresos" fill="#10b981" radius={[4, 4, 0, 0]} />
                            <Bar name="Gastos" dataKey="gastos" fill="#ef4444" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </>
      )}
    </div>
  );
}