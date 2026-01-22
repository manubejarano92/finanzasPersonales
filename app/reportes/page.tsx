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

  // Generamos lista de años para el selector
  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    fetchData();
  }, [selectedYear]);

  async function fetchData() {
    try {
      setLoading(true);
      
      // 1. Pedimos TODO el año seleccionado
      // (Supabase permite filtrar por rango de fechas, pero para simplificar pedimos todo y filtramos en JS)
      const { data: txs, error } = await supabase
        .from('transacciones')
        .select('*');

      if (error) throw error;

      // 2. Preparamos la estructura de 12 meses vacía
      const meses = ["Ene", "Feb", "Mar", "Abr", "May", "Jun", "Jul", "Ago", "Sep", "Oct", "Nov", "Dic"];
      const chartData = meses.map(name => ({ name, ingresos: 0, gastos: 0 }));

      let totalIngresos = 0;
      let totalGastos = 0;

      // 3. Rellenamos los datos
      txs?.forEach((tx) => {
        const fecha = new Date(tx.fecha);
        
        // Solo procesamos si es del año seleccionado
        if (fecha.getFullYear() === selectedYear) {
            const mesIndex = fecha.getMonth(); // 0-11
            const monto = Math.abs(Number(tx.monto));

            if (tx.tipo === 'ingreso') {
                chartData[mesIndex].ingresos += monto;
                totalIngresos += monto;
            } else {
                chartData[mesIndex].gastos += monto;
                totalGastos += monto;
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
      
      {/* HEADER + SELECTOR AÑO */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            Reportes Anuales 📊
          </h1>
          <p className="text-slate-500">Perspectiva completa de tus finanzas.</p>
        </div>
        
        <div className="bg-white p-1 rounded-xl shadow-sm border border-slate-200 flex items-center gap-2 px-3">
            <Calendar size={18} className="text-slate-400" />
            <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent text-slate-700 font-bold py-2 outline-none cursor-pointer hover:bg-slate-50 rounded-lg"
            >
                {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                ))}
            </select>
        </div>
      </div>

      {loading ? (
        <div className="h-96 flex items-center justify-center text-slate-400">
            <Loader2 className="animate-spin mr-2" /> Cargando análisis...
        </div>
      ) : (
        <>
            {/* TARJETAS RESUMEN ANUAL */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-emerald-100 text-emerald-600 rounded-lg"><TrendingUp size={20}/></div>
                        <span className="text-slate-500 font-medium">Ingresado en {selectedYear}</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{anualSummary.ingresos.toFixed(0)} €</h2>
                </div>

                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-red-100 text-red-600 rounded-lg"><TrendingDown size={20}/></div>
                        <span className="text-slate-500 font-medium">Gastado en {selectedYear}</span>
                    </div>
                    <h2 className="text-3xl font-bold text-slate-800">{anualSummary.gastos.toFixed(0)} €</h2>
                </div>

                <div className="bg-blue-600 p-6 rounded-2xl shadow-lg shadow-blue-200 text-white">
                    <div className="flex items-center gap-3 mb-2">
                        <div className="p-2 bg-blue-500 bg-opacity-50 text-white rounded-lg"><PiggyBank size={20}/></div>
                        <span className="text-blue-100 font-medium">Ahorro Neto</span>
                    </div>
                    <h2 className="text-3xl font-bold">{anualSummary.ahorro.toFixed(0)} €</h2>
                    <p className="text-sm text-blue-200 mt-1">Has ahorrado un {anualSummary.tasaAhorro}% este año</p>
                </div>
            </div>

            {/* GRÁFICO COMPARATIVO */}
            <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-[500px] flex flex-col">
                <h3 className="text-lg font-bold text-slate-800 mb-6">Comparativa Mensual</h3>
                <div className="flex-1 w-full min-h-0">
                    <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                            data={data}
                            margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                            barSize={20}
                        >
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                            <XAxis 
                                dataKey="name" 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: '#64748b', fontSize: 12 }} 
                                dy={10}
                            />
                            <YAxis 
                                axisLine={false} 
                                tickLine={false} 
                                tick={{ fill: '#64748b', fontSize: 12 }} 
                                tickFormatter={(value) => `${value/1000}k`} 
                            />
                            <Tooltip 
                                cursor={{fill: '#f1f5f9'}}
                                contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
                                formatter={(value: number) => [`${value} €`]}
                            />
                            <Legend 
                                verticalAlign="top" 
                                height={36}
                                iconType="circle"
                            />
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