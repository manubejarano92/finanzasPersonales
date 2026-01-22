"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatearFecha } from "@/lib/utils"; 
import { DollarSign, TrendingUp, TrendingDown, ShoppingBag, Car, Film, Utensils, Zap, Wallet, LucideIcon, Calendar } from "lucide-react";
import ExpenseChart from "@/components/ExpenseChart";

export default function Home() {
  
  // 1. ESTADO PARA LOS FILTROS DE FECHA (Por defecto: Hoy)
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth()); // 0 = Enero
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [resumen, setResumen] = useState({
    saldoGlobal: 0,    // Histórico completo (Tu dinero real)
    ingresosMes: 0,    // Solo del mes seleccionado
    gastosMes: 0,      // Solo del mes seleccionado
    balanceMes: 0,     // Ahorro del mes (Ingresos - Gastos)
    recientes: [] as any[],
    chartData: [] as any[] // Datos día a día para el gráfico
  });
  
  const [loading, setLoading] = useState(true);

  // Nombres de meses para el selector y visualización
  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  
  // Generamos lista de años (ej: 2024, 2025, 2026)
  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    calcularResumen();
  }, [selectedMonth, selectedYear]); // Recalcular cuando cambie la fecha

  async function calcularResumen() {
    try {
      setLoading(true);
      
      // Pedimos TODO para poder calcular el global y luego filtrar en memoria
      // (Para apps pequeñas es más rápido que hacer 2 peticiones a DB)
      const { data, error } = await supabase
        .from('transacciones')
        .select('*')
        .order('fecha', { ascending: false }); 
      
      if (error) throw error;

      let globalBalance = 0;
      let mesIngresos = 0;
      let mesGastos = 0;

      // Mapa para el gráfico (Días del 1 al 31)
      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const chartMap = new Map();
      
      // Inicializamos todos los días a 0
      for (let i = 1; i <= daysInMonth; i++) {
        chartMap.set(i, { name: `${i}`, gastos: 0, ingresos: 0 });
      }

      const txsDelMes: any[] = [];

      data?.forEach((tx) => {
        const monto = Number(tx.monto);
        const fechaTx = new Date(tx.fecha);
        
        // 1. CÁLCULO GLOBAL (Siempre suma todo)
        // El saldo global es la suma de todos los movimientos de la historia
        // (Ingresos positivos, Gastos negativos)
        if (tx.tipo === 'ingreso') globalBalance += monto;
        else globalBalance -= Math.abs(monto);

        // 2. FILTRO MENSUAL
        // Comprobamos si la transacción pertenece al mes/año seleccionados
        const esEsteMes = fechaTx.getMonth() === selectedMonth && fechaTx.getFullYear() === selectedYear;

        if (esEsteMes) {
            txsDelMes.push(tx); // Guardamos para la lista de "Recientes" filtrada

            if (tx.tipo === 'ingreso') {
                mesIngresos += monto;
                // Gráfico
                const dia = fechaTx.getDate();
                if (chartMap.has(dia)) chartMap.get(dia).ingresos += monto;
            } else {
                mesGastos += Math.abs(monto);
                // Gráfico
                const dia = fechaTx.getDate();
                if (chartMap.has(dia)) chartMap.get(dia).gastos += Math.abs(monto);
            }
        }
      });

      // Preparamos datos del gráfico
      const chartDataArray = Array.from(chartMap.values());

      setResumen({
        saldoGlobal: globalBalance,
        ingresosMes: mesIngresos,
        gastosMes: mesGastos,
        balanceMes: mesIngresos - mesGastos,
        recientes: txsDelMes.slice(0, 5), // Las 5 últimas DE ESE MES
        chartData: chartDataArray
      });

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const balanceNegativoGlobal = resumen.saldoGlobal < 0;
  const balanceNegativoMes = resumen.balanceMes < 0;

  const getIconoCategoria = (cat: string) => {
    switch(cat) {
      case "Comida": return { icon: Utensils, color: "bg-orange-100 text-orange-600" };
      case "Transporte": return { icon: Car, color: "bg-blue-100 text-blue-600" };
      case "Ocio": return { icon: Film, color: "bg-purple-100 text-purple-600" };
      case "Casa": return { icon: Zap, color: "bg-amber-100 text-amber-600" };
      case "Nómina": return { icon: Wallet, color: "bg-emerald-100 text-emerald-600" };
      default: return { icon: ShoppingBag, color: "bg-slate-100 text-slate-600" };
    }
  };

  return (
    <div className="p-8 bg-slate-50 min-h-screen space-y-8">
      
      {/* HEADER CON FILTROS */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">
            Panel Financiero
          </h1>
          <p className="text-slate-500">Resumen de tu actividad.</p>
        </div>
        
        {/* SELECTORES DE FECHA */}
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
            <select 
                value={selectedMonth} 
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="bg-transparent text-slate-700 font-bold py-2 pl-4 pr-2 outline-none cursor-pointer hover:bg-slate-50 rounded-lg"
            >
                {meses.map((mes, index) => (
                    <option key={index} value={index}>{mes}</option>
                ))}
            </select>
            <div className="w-px bg-slate-200 my-2"></div>
            <select 
                value={selectedYear} 
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="bg-transparent text-slate-700 font-bold py-2 pl-2 pr-4 outline-none cursor-pointer hover:bg-slate-50 rounded-lg"
            >
                {years.map((year) => (
                    <option key={year} value={year}>{year}</option>
                ))}
            </select>
        </div>
      </div>

      {/* TARJETAS KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* 1. BALANCE TOTAL (GLOBAL - NO AFECTADO POR EL MES) */}
        <div className={`p-6 rounded-2xl shadow-sm border flex flex-col justify-between h-36 transition-colors ${
            balanceNegativoGlobal ? 'bg-red-50 border-red-100' : 'bg-blue-600 border-blue-500 text-white'
        }`}>
          <div className="flex justify-between items-start">
            <span className={`font-medium ${balanceNegativoGlobal ? 'text-red-600' : 'text-blue-100'}`}>
                Balance Total (Global)
            </span>
            <div className={`p-2 rounded-lg ${
                balanceNegativoGlobal ? 'bg-red-100 text-red-600' : 'bg-blue-500 bg-opacity-50 text-white'
            }`}>
              <Wallet size={20} />
            </div>
          </div>
          <div>
            <h2 className={`text-4xl font-bold ${balanceNegativoGlobal ? 'text-red-700' : ''}`}>
                {loading ? "..." : `${resumen.saldoGlobal.toFixed(2)} €`}
            </h2>
            <p className={`text-xs mt-1 ${balanceNegativoGlobal ? 'text-red-400' : 'text-blue-200'}`}>
                Dinero actual en cuenta
            </p>
          </div>
        </div>

        {/* 2. INGRESOS (DEL MES SELECCIONADO) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-36">
          <div className="flex justify-between items-start">
            <span className="text-slate-500 font-medium">Ingresos de {meses[selectedMonth]}</span>
            <div className="p-2 bg-green-50 rounded-lg text-green-600">
              <TrendingUp size={20} />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-slate-800">
            {loading ? "..." : `${resumen.ingresosMes.toFixed(2)} €`}
          </h2>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden">
             <div className="h-full bg-green-500 w-full opacity-50"></div>
          </div>
        </div>

        {/* 3. GASTOS (DEL MES SELECCIONADO) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-36">
          <div className="flex justify-between items-start">
            <span className="text-slate-500 font-medium">Gastos de {meses[selectedMonth]}</span>
            <div className="p-2 bg-red-50 rounded-lg text-red-600">
              <TrendingDown size={20} />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-slate-800">
            {loading ? "..." : `${resumen.gastosMes.toFixed(2)} €`}
          </h2>
          {/* Pequeño indicador visual de balance del mes */}
          <p className={`text-xs mt-2 font-bold ${balanceNegativoMes ? 'text-red-500' : 'text-green-500'}`}>
            {balanceNegativoMes ? 'Gastando más de lo ingresado' : 'Ahorro positivo este mes'}
          </p>
        </div>

      </div>

      {/* SECCIÓN INFERIOR */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* GRÁFICO DIARIO */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-96 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-6">
            Actividad Diaria en {meses[selectedMonth]}
          </h3>
          <div className="flex-1 w-full min-h-0">
             <ExpenseChart data={resumen.chartData} />
          </div>
        </div>

        {/* RECIENTES (FILTRADOS POR MES) */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-96 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-6">
             Movimientos de {meses[selectedMonth]}
          </h3>
          
          <div className="flex-1 overflow-y-auto space-y-6 pr-2">
            
            {loading ? (
              <p className="text-center text-slate-400 mt-10">Calculando...</p>
            ) : resumen.recientes.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-400">
                  <Calendar size={40} className="mb-2 opacity-20" />
                  <p className="text-sm">Sin movimientos este mes</p>
               </div>
            ) : (
              resumen.recientes.map((tx) => {
                const estilo = getIconoCategoria(tx.categoria || "General");
                const Icono = estilo.icon;
                
                return (
                  <div key={tx.id} className="flex justify-between items-center group cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors -mx-2">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-full ${estilo.color}`}>
                          <Icono size={20} />
                        </div>
                        <div>
                          <p className="font-bold text-slate-800">{tx.descripcion}</p>
                          <p className="text-xs text-slate-400 capitalize">
                             {formatearFecha(tx.fecha)}
                          </p>
                        </div>
                    </div>
                    <span className={`font-bold ${tx.tipo === 'ingreso' ? 'text-green-600' : 'text-red-500'}`}>
                      {tx.tipo === 'ingreso' ? '+' : ''}{Number(tx.monto).toFixed(2)} €
                    </span>
                  </div>
                );
              })
            )}

          </div>

          <a href="/transacciones" className="text-blue-600 text-sm font-semibold mt-4 text-center hover:underline block">
            Ir al historial completo
          </a>
        </div>
      </div>
    </div>
  );
}