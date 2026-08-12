"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { formatearFecha } from "@/lib/utils"; 
import { DollarSign, TrendingUp, TrendingDown, ShoppingBag, Car, Film, Utensils, Zap, Wallet, Calendar, ArrowRightLeft } from "lucide-react";
import ExpenseChart from "@/components/ExpenseChart";
import { useGlobal } from "@/context/GlobalContext"; // <--- 1. IMPORTAMOS EL ESTADO GLOBAL

export default function Home() {
  
  // 2. EXTRAEMOS LAS CUENTAS GLOBALES
  const { cuentas, loadingGlobal } = useGlobal();

  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  const [resumen, setResumen] = useState({
    saldoGlobal: 0,
    ingresosMes: 0,
    gastosMes: 0,
    balanceMes: 0,
    recientes: [] as any[],
    chartData: [] as any[]
  });
  
  const [nombreCuentaBase, setNombreCuentaBase] = useState("Todas las cuentas");
  const [loading, setLoading] = useState(true);

  const meses = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const currentYear = new Date().getFullYear();
  const years = Array.from({length: 5}, (_, i) => currentYear - 2 + i);

  useEffect(() => {
    if (!loadingGlobal) {
      calcularResumen();
    }
  }, [selectedMonth, selectedYear, cuentas, loadingGlobal]);

  async function calcularResumen() {
    try {
      setLoading(true);
      
      // 3. AISLAMOS "BBVA" DESDE LA MEMORIA GLOBAL (Sin llamada extra a Supabase)
      const cuentaBBVA = cuentas?.find(c => c.nombre.toLowerCase().includes('bbva'));
      const bbvaId = cuentaBBVA ? cuentaBBVA.id : null;

      if (cuentaBBVA) {
          setNombreCuentaBase(cuentaBBVA.nombre);
      } else {
          setNombreCuentaBase("Todas las cuentas");
      }

      // OBTENER TRANSACCIONES DEL PERIODO
      const { data, error } = await supabase
        .from('transacciones')
        .select('*')
        .order('fecha', { ascending: false }); 
      
      if (error) throw error;

      let globalBalance = 0;
      let mesIngresos = 0;
      let mesGastos = 0;

      const daysInMonth = new Date(selectedYear, selectedMonth + 1, 0).getDate();
      const chartMap = new Map();
      
      for (let i = 1; i <= daysInMonth; i++) {
        chartMap.set(i, { name: `${i}`, gastos: 0, ingresos: 0 });
      }

      const txsDelMes: any[] = [];

      const targetMonthStr = String(selectedMonth + 1).padStart(2, '0');
      const targetYearStr = String(selectedYear);
      const prefijoMes = `${targetYearStr}-${targetMonthStr}`;

      data?.forEach((tx) => {
        const monto = Math.abs(Number(tx.monto)); 
        const tipo = tx.tipo ? tx.tipo.toLowerCase().trim() : 'gasto';
        const dateString = tx.fecha.split('T')[0]; 
        
        // --- FILTRO MAESTRO: SOLO CUENTA BBVA ---
        const esCuentaValida = bbvaId ? tx.cuenta_id === bbvaId : true;

        if (esCuentaValida) {
            
            // 1. CÁLCULO DE BALANCE GLOBAL (BBVA)
            if (tipo === 'ingreso' || tipo === 'transferencia_entrada') {
                globalBalance += monto;
            } else if (tipo === 'gasto' || tipo === 'transferencia_salida') {
                globalBalance -= monto;
            }

            // 2. CÁLCULO MENSUAL ESTRICTO (BBVA)
            if (dateString.startsWith(prefijoMes)) {
                txsDelMes.push(tx);

                if (tipo === 'ingreso') {
                    mesIngresos += monto;
                    const txDay = Number(dateString.split('-')[2]);
                    if (chartMap.has(txDay)) chartMap.get(txDay).ingresos += monto;
                } 
                else if (tipo === 'gasto') { 
                    mesGastos += monto;
                    const txDay = Number(dateString.split('-')[2]);
                    if (chartMap.has(txDay)) chartMap.get(txDay).gastos += monto;
                }
            }
        }
      });

      setResumen({
        saldoGlobal: globalBalance,
        ingresosMes: mesIngresos,
        gastosMes: mesGastos,
        balanceMes: mesIngresos - mesGastos,
        recientes: txsDelMes.slice(0, 5),
        chartData: Array.from(chartMap.values())
      });

    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  }

  const balanceNegativoGlobal = resumen.saldoGlobal < 0;
  const balanceNegativoMes = resumen.balanceMes < 0;

  const getIconoCategoria = (cat: string, tipo: string) => {
    if (tipo && tipo.includes('transferencia')) return { icon: ArrowRightLeft, color: "bg-blue-100 text-blue-600" };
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
          <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-2">Panel Financiero</h1>
          <p className="text-slate-500">Resumen de tu actividad.</p>
        </div>
        
        <div className="flex bg-white p-1 rounded-xl shadow-sm border border-slate-200">
            <select value={selectedMonth} onChange={(e) => setSelectedMonth(Number(e.target.value))} className="bg-transparent text-slate-700 font-bold py-2 pl-4 pr-2 outline-none cursor-pointer hover:bg-slate-50 rounded-lg">
                {meses.map((mes, index) => <option key={index} value={index}>{mes}</option>)}
            </select>
            <div className="w-px bg-slate-200 my-2"></div>
            <select value={selectedYear} onChange={(e) => setSelectedYear(Number(e.target.value))} className="bg-transparent text-slate-700 font-bold py-2 pl-2 pr-4 outline-none cursor-pointer hover:bg-slate-50 rounded-lg">
                {years.map((year) => <option key={year} value={year}>{year}</option>)}
            </select>
        </div>
      </div>

      {/* TARJETAS KPI */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        <div className={`p-6 rounded-2xl shadow-sm border flex flex-col justify-between h-36 transition-colors ${balanceNegativoGlobal ? 'bg-red-50 border-red-100' : 'bg-blue-600 border-blue-500 text-white'}`}>
          <div className="flex justify-between items-start">
            <span className={`font-medium ${balanceNegativoGlobal ? 'text-red-600' : 'text-blue-100'}`}>Balance Total</span>
            <div className={`p-2 rounded-lg ${balanceNegativoGlobal ? 'bg-red-100 text-red-600' : 'bg-blue-500 bg-opacity-50 text-white'}`}><Wallet size={20} /></div>
          </div>
          <div>
            <h2 className={`text-4xl font-bold ${balanceNegativoGlobal ? 'text-red-700' : ''}`}>
                {loading || loadingGlobal ? "..." : `${resumen.saldoGlobal.toLocaleString('es-ES', {minimumFractionDigits: 2})} €`}
            </h2>
            <p className={`text-xs mt-1 font-medium ${balanceNegativoGlobal ? 'text-red-400' : 'text-blue-200'}`}>
                Cuenta vinculada: {nombreCuentaBase}
            </p>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-36">
          <div className="flex justify-between items-start">
            <span className="text-slate-500 font-medium">Ingresos de {meses[selectedMonth]}</span>
            <div className="p-2 bg-green-50 rounded-lg text-green-600"><TrendingUp size={20} /></div>
          </div>
          <h2 className="text-3xl font-bold text-slate-800">{loading || loadingGlobal ? "..." : `${resumen.ingresosMes.toLocaleString('es-ES', {minimumFractionDigits: 2})} €`}</h2>
          <div className="w-full bg-slate-100 h-1.5 rounded-full mt-2 overflow-hidden"><div className="h-full bg-green-500 w-full opacity-50"></div></div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-36">
          <div className="flex justify-between items-start">
            <span className="text-slate-500 font-medium">Gastos de {meses[selectedMonth]}</span>
            <div className="p-2 bg-red-50 rounded-lg text-red-600"><TrendingDown size={20} /></div>
          </div>
          <h2 className="text-3xl font-bold text-slate-800">{loading || loadingGlobal ? "..." : `${resumen.gastosMes.toLocaleString('es-ES', {minimumFractionDigits: 2})} €`}</h2>
          <p className={`text-xs mt-2 font-bold ${balanceNegativoMes ? 'text-red-500' : 'text-green-500'}`}>{balanceNegativoMes ? 'Gastando más de lo ingresado' : 'Ahorro positivo este mes'}</p>
        </div>

      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-96 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Actividad Diaria en {meses[selectedMonth]}</h3>
          <div className="flex-1 w-full min-h-0"><ExpenseChart data={resumen.chartData} /></div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 h-96 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-6">Movimientos en BBVA</h3>
          <div className="flex-1 overflow-y-auto space-y-6 pr-2">
            {loading || loadingGlobal ? <p className="text-center text-slate-400 mt-10">Calculando...</p> : resumen.recientes.length === 0 ? (
               <div className="flex flex-col items-center justify-center h-full text-slate-400"><Calendar size={40} className="mb-2 opacity-20" /><p className="text-sm">Sin movimientos</p></div>
            ) : (
              resumen.recientes.map((tx) => {
                const estilo = getIconoCategoria(tx.categoria || "General", tx.tipo);
                const esTransfer = tx.tipo?.includes('transferencia');
                const esIngreso = tx.tipo === 'ingreso' || tx.tipo === 'transferencia_entrada';

                return (
                  <div key={tx.id} className="flex justify-between items-center group cursor-pointer hover:bg-slate-50 p-2 rounded-xl transition-colors -mx-2">
                    <div className="flex items-center gap-4">
                        <div className={`p-3 rounded-full ${estilo.color}`}><estilo.icon size={20} /></div>
                        <div>
                          <p className="font-bold text-slate-800 truncate max-w-[120px]">{tx.descripcion}</p>
                          <p className="text-xs text-slate-400 capitalize">{formatearFecha(tx.fecha)}</p>
                        </div>
                    </div>
                    <span className={`font-bold ${esTransfer ? 'text-blue-600' : esIngreso ? 'text-green-600' : 'text-red-500'}`}>
                      {esIngreso ? '+' : '-'}{Math.abs(Number(tx.monto)).toLocaleString('es-ES', {minimumFractionDigits: 2})} €
                    </span>
                  </div>
                );
              })
            )}
          </div>
          <a href="/transacciones" className="text-blue-600 text-sm font-semibold mt-4 text-center hover:underline block">Ir al historial completo</a>
        </div>
      </div>
    </div>
  );
}