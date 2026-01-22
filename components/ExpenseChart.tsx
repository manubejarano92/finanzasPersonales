"use client";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

// Definimos qué forma tienen los datos que vamos a recibir
interface ChartData {
  name: string;   // Ej: "Ene"
  gastos: number; // Ej: 150
  ingresos: number; // Ej: 2000
}

interface Props {
  data?: ChartData[]; // Hacemos que la data sea opcional para que no falle si está vacía
}

export default function ExpenseChart({ data = [] }: Props) {
  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={data}
          margin={{ top: 10, right: 30, left: 0, bottom: 0 }}
        >
          <defs>
            <linearGradient id="colorGastos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/> {/* Rojo para gastos */}
              <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorIngresos" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/> {/* Verde para ingresos */}
              <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
            </linearGradient>
          </defs>
          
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
            tickFormatter={(value) => `${value}€`}
          />
          
          <Tooltip 
            contentStyle={{ backgroundColor: '#fff', borderRadius: '12px', border: '1px solid #e2e8f0' }}
            formatter={(value) => [`${value} €`]}
          />
          
          {/* Área de Gastos (Roja) */}
          <Area 
            type="monotone" 
            dataKey="gastos" 
            stroke="#ef4444" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorGastos)" 
          />
          
          {
          <Area 
            type="monotone" 
            dataKey="ingresos" 
            stroke="#10b981" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorIngresos)" 
          /> 
          }

        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}