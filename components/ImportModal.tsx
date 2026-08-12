"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import { useGlobal } from "@/context/GlobalContext";
import * as XLSX from 'xlsx';
import { X, UploadCloud, ArrowRight, CheckCircle, Loader2, AlertTriangle, FileSpreadsheet } from "lucide-react";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function ImportModal({ isOpen, onClose, onSuccess }: Props) {
  const { cuentas, categorias } = useGlobal();
  
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [loading, setLoading] = useState(false);
  
  const [excelData, setExcelData] = useState<any[]>([]);
  const [excelHeaders, setExcelHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState({ fecha: "", descripcion: "", monto: "" });

  const [targetAccount, setTargetAccount] = useState(cuentas.length > 0 ? cuentas[0].id : "");
  const [parsedTransactions, setParsedTransactions] = useState<any[]>([]);

  // --- CEREBRO DE AUTOCATEGORIZACIÓN ---
  const autoCategorize = (descripcion: string) => {
    if (!descripcion) return categorias.length > 0 ? categorias[0].nombre : "General";
    
    const desc = descripcion.toLowerCase();
    let suggested = "";

    // 1. DICCIONARIO DE PALABRAS CLAVE
    if (desc.includes("nomina") || desc.includes("nómina") || desc.includes("salario")) suggested = "Nómina";
    else if (desc.includes("petroprix") || desc.includes("repsol") || desc.includes("cepsa") || desc.includes("bp") || desc.includes("gasolinera")) suggested = "Transporte";
    else if (desc.includes("mercadona") || desc.includes("carrefour") || desc.includes("ahorramas") || desc.includes("dia ") || desc.includes("lidl") || desc.includes("aldi")) suggested = "Comida";
    else if (desc.includes("dazn") || desc.includes("netflix") || desc.includes("spotify") || desc.includes("movistar") || desc.includes("kinepolis") || desc.includes("cine")) suggested = "Ocio";
    else if (desc.includes("zalando") || desc.includes("zara") || desc.includes("amazon") || desc.includes("shein") || desc.includes("nike")) suggested = "Compras";
    else if (desc.includes("bizum")) suggested = "Bizum";
    else if (desc.includes("iberdrola") || desc.includes("endesa") || desc.includes("naturgy") || desc.includes("agua") || desc.includes("luz")) suggested = "Casa";

    // 2. BUSCAR MATCH CON LAS CATEGORÍAS REALES DEL USUARIO
    if (suggested && categorias.length > 0) {
        const match = categorias.find(c => c.nombre?.toLowerCase().includes(suggested.toLowerCase()) || suggested.toLowerCase().includes(c.nombre?.toLowerCase()));
        if (match) return match.nombre;

        // Sinónimos
        if (suggested === "Transporte") {
            const alt = categorias.find(c => c.nombre?.toLowerCase().includes("coche") || c.nombre?.toLowerCase().includes("vehiculo"));
            if (alt) return alt.nombre;
        }
        if (suggested === "Comida") {
            const alt = categorias.find(c => c.nombre?.toLowerCase().includes("supermercado") || c.nombre?.toLowerCase().includes("compra"));
            if (alt) return alt.nombre;
        }
    }

    return categorias.length > 0 ? categorias[0].nombre : "General";
  };

  // 1. LEER EXCEL
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (cuentas.length === 0) {
        alert("🚨 Necesitas crear al menos una cuenta en la app antes de importar datos.");
        return;
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const arrayBuffer = evt.target?.result as ArrayBuffer;
        const wb = XLSX.read(arrayBuffer, { type: 'array', cellDates: true }); 
        const wsname = wb.SheetNames[0]; 
        const ws = wb.Sheets[wsname];
        
        const data = XLSX.utils.sheet_to_json(ws, { header: 1, defval: "" }) as any[][];
        
        let headerRowIndex = 0;
        for (let i = 0; i < Math.min(15, data.length); i++) {
            const row = data[i];
            const rowStr = row.map(cell => cell ? String(cell).toLowerCase().trim() : "");
            
            if (rowStr.includes('fecha') || (rowStr.some(c => c.includes('concepto')) && rowStr.some(c => c.includes('importe')))) {
                headerRowIndex = i;
                break;
            }
        }

        const rawHeaders = data[headerRowIndex] || [];
        
        // --- SOLUCIÓN AL ERROR DE REACT: Deduplicar cabeceras (ej: Divisa y Divisa (1)) ---
        const seenHeaders = new Set<string>();
        const cleanHeaders = rawHeaders.map((h, i) => {
            let baseName = h ? h.toString().trim() : `Columna_${i}`;
            let finalName = baseName;
            let counter = 1;
            while (seenHeaders.has(finalName)) {
                finalName = `${baseName} (${counter})`;
                counter++;
            }
            seenHeaders.add(finalName);
            return finalName;
        });
        
        const rows = data.slice(headerRowIndex + 1);
        
        const formattedData = rows
            .filter(row => row.length > 0 && row.some(cell => cell !== ""))
            .map(row => {
                let obj: any = {};
                cleanHeaders.forEach((h, i) => { if (h) obj[h] = row[i]; });
                return obj;
            });

        if (formattedData.length > 0) {
          setExcelHeaders(cleanHeaders);
          setExcelData(formattedData);
          
          const guessMapping = { fecha: "", descripcion: "", monto: "" };
          cleanHeaders.forEach(h => {
            const lower = h.toLowerCase();
            if (lower === 'fecha' || lower === 'date') guessMapping.fecha = h;
            if (lower === 'concepto' || lower === 'descripción' || lower === 'description') guessMapping.descripcion = h;
            if (lower === 'importe' || lower === 'monto' || lower === 'amount') guessMapping.monto = h;
          });
          
          setMapping(guessMapping);
          setStep(2);
        } else {
          alert("El archivo parece estar vacío o no pudimos leer los datos.");
        }
      } catch (err) {
        console.error("Error XLSX:", err);
        alert("Error crítico al leer el archivo Excel. Asegúrate de que es válido.");
      }
    };
    reader.readAsArrayBuffer(file);
  };

  // 2. PROCESAR MAPEO 
  const handleMappingComplete = () => {
    if (!mapping.fecha || !mapping.descripcion || !mapping.monto) {
      return alert("Por favor, selecciona al menos Fecha, Concepto e Importe.");
    }

    const preview = excelData
      .filter(row => row[mapping.monto] !== undefined && row[mapping.monto] !== "") 
      .map((row, index) => {
      
      let numMonto = 0;
      const rawMonto = row[mapping.monto];
      
      if (typeof rawMonto === 'number') {
          numMonto = rawMonto; 
      } else if (typeof rawMonto === 'string') {
          let cleanStr = rawMonto.replace(/[€$]/g, '').trim();
          if (cleanStr.match(/\d+\.\d{3},\d{2}/)) {
              cleanStr = cleanStr.replace(/\./g, '').replace(',', '.'); 
          } else if (cleanStr.match(/\d+,\d{2}/)) {
              cleanStr = cleanStr.replace(',', '.'); 
          }
          numMonto = parseFloat(cleanStr) || 0;
      }

      const tipo = numMonto < 0 ? 'gasto' : 'ingreso';

      let isoFecha = new Date().toISOString().split('T')[0];
      const rawFecha = row[mapping.fecha];
      
      if (rawFecha instanceof Date) {
          const d = new Date(rawFecha.getTime() - (rawFecha.getTimezoneOffset() * 60000));
          if (!isNaN(d.getTime())) isoFecha = d.toISOString().split('T')[0];
      } else if (typeof rawFecha === 'string') {
          const textFecha = rawFecha.trim();
          if (textFecha.includes('/')) {
            const parts = textFecha.split('/');
            if (parts.length === 3) {
               if (parts[2].length === 4) isoFecha = `${parts[2]}-${parts[1].padStart(2,'0')}-${parts[0].padStart(2,'0')}`;
               else isoFecha = `${parts[0]}-${parts[1].padStart(2,'0')}-${parts[2].padStart(2,'0')}`;
            }
          } else if (textFecha.includes('-')) {
              isoFecha = textFecha.substring(0, 10);
          }
      }

      const descripcionFinal = row[mapping.descripcion]?.toString().substring(0, 80) || "Sin descripción";

      return {
        _id: index,
        descripcion: descripcionFinal,
        monto: Math.abs(numMonto), 
        tipo: tipo,
        fecha: isoFecha,
        categoria: autoCategorize(descripcionFinal), 
        cuenta_id: Number(targetAccount), 
        selected: true
      };
    });

    setParsedTransactions(preview);
    setStep(3);
  };

  // 3. GUARDAR EN BASE DE DATOS
  const handleImport = async () => {
    setLoading(true);
    
    const targetAccountId = Number(targetAccount);
    if (!targetAccountId) {
        alert("Error: No se ha seleccionado una cuenta válida.");
        setLoading(false);
        return;
    }

    const toImport = parsedTransactions.filter(t => t.selected).map(t => ({
        descripcion: t.descripcion,
        monto: t.monto,
        tipo: t.tipo,
        fecha: t.fecha,
        categoria: t.categoria,
        cuenta_id: targetAccountId
    }));

    try {
      const { error } = await supabase.from('transacciones').insert(toImport);
      if (error) {
          console.error("Error Supabase:", error);
          throw new Error(error.message); 
      }
      
      onSuccess();
      onClose();
    } catch (error: any) {
      alert(`Hubo un error al guardar en la nube: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const toggleRow = (index: number) => {
    const updated = [...parsedTransactions];
    updated[index].selected = !updated[index].selected;
    setParsedTransactions(updated);
  };

  const updateCategory = (index: number, newCategory: string) => {
    const updated = [...parsedTransactions];
    updated[index].categoria = newCategory;
    setParsedTransactions(updated);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        
        <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-center bg-slate-50 flex-shrink-0">
          <div>
            <h2 className="font-bold text-lg text-slate-800">Importar Transacciones</h2>
            <p className="text-xs text-slate-500 font-medium">Desde Excel (.xlsx) o CSV</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full text-slate-500"><X size={20} /></button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          
          {step === 1 && (
            <div className="flex flex-col items-center justify-center py-10 space-y-4">
               <div className="w-20 h-20 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600 mb-2">
                 <FileSpreadsheet size={40} />
               </div>
               <h3 className="text-xl font-bold text-slate-800">Sube el archivo de tu Banco</h3>
               <p className="text-slate-500 text-sm text-center max-w-sm mb-6">
                 Arrastra aquí el archivo <b>.xlsx</b> (Excel) o <b>.csv</b> que te descargas directamente de la web del banco.
               </p>
               <label className="bg-slate-900 hover:bg-black cursor-pointer text-white px-8 py-3 rounded-xl font-bold transition-all shadow-lg shadow-slate-200 flex items-center gap-2">
                 <UploadCloud size={20} />
                 Seleccionar Archivo
                 <input type="file" accept=".csv, application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/vnd.ms-excel" className="hidden" onChange={handleFileUpload} />
               </label>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-xl flex items-start gap-3">
                <AlertTriangle className="shrink-0 mt-0.5 text-blue-600" size={20} />
                <p className="text-sm font-medium">Hemos leído el Excel e identificado <b>{excelHeaders.length} columnas</b>. Confirma que la auto-detección es correcta.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Columna de FECHA</label>
                  <select value={mapping.fecha} onChange={(e) => setMapping({...mapping, fecha: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium">
                    <option value="">Selecciona...</option>
                    {/* SOLUCIÓN AL ERROR DE REACT: usar el index como key */}
                    {excelHeaders.map((h, i) => <option key={i} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Columna de CONCEPTO</label>
                  <select value={mapping.descripcion} onChange={(e) => setMapping({...mapping, descripcion: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium">
                    <option value="">Selecciona...</option>
                    {excelHeaders.map((h, i) => <option key={i} value={h}>{h}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Columna de IMPORTE</label>
                  <select value={mapping.monto} onChange={(e) => setMapping({...mapping, monto: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium">
                    <option value="">Selecciona...</option>
                    {excelHeaders.map((h, i) => <option key={i} value={h}>{h}</option>)}
                  </select>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-end">
                 <button onClick={handleMappingComplete} className="bg-slate-900 text-white px-6 py-3 rounded-xl font-bold hover:bg-black transition-all flex items-center gap-2 shadow-lg shadow-slate-200">
                   Categorizar y Revisar <ArrowRight size={18} />
                 </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6 animate-in slide-in-from-right-4">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <p className="text-sm text-slate-600">
                  Hemos pre-categorizado tus <b>{parsedTransactions.filter(t => t.selected).length}</b> movimientos. Revísalos y ajústalos si es necesario.
                </p>
                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200">
                  <span className="text-xs font-bold text-slate-500 uppercase px-2">Destino:</span>
                  <select value={targetAccount} onChange={(e) => setTargetAccount(e.target.value)} className="bg-white border border-slate-200 text-sm font-bold p-1.5 rounded-lg outline-none cursor-pointer">
                    {cuentas.map(c => <option key={c.id} value={c.id}>{c.nombre}</option>)}
                  </select>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs">
                    <tr>
                      <th className="p-3 w-10 text-center">In</th>
                      <th className="p-3 w-24">Fecha</th>
                      <th className="p-3">Concepto</th>
                      <th className="p-3 w-48">Categoría</th>
                      <th className="p-3 text-right">Monto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {parsedTransactions.slice(0, 100).map((tx, idx) => (
                      <tr key={idx} className={!tx.selected ? "opacity-40 bg-slate-50" : "hover:bg-slate-50 transition-colors"}>
                        <td className="p-3 text-center">
                          <input type="checkbox" checked={tx.selected} onChange={() => toggleRow(idx)} className="w-4 h-4 accent-blue-600 cursor-pointer" />
                        </td>
                        <td className="p-3 font-medium text-slate-600">{tx.fecha}</td>
                        <td className="p-3 font-bold text-slate-800 truncate max-w-[200px]" title={tx.descripcion}>{tx.descripcion}</td>
                        
                        <td className="p-3">
                           <select 
                             value={tx.categoria} 
                             onChange={(e) => updateCategory(idx, e.target.value)}
                             disabled={!tx.selected}
                             className={`w-full p-1.5 rounded-lg border outline-none text-xs font-bold transition-colors ${!tx.selected ? 'bg-transparent border-transparent' : 'bg-slate-50 border-slate-200 focus:border-blue-500'}`}
                           >
                             {categorias.map(cat => <option key={cat.id} value={cat.nombre}>{cat.nombre}</option>)}
                           </select>
                        </td>

                        <td className={`p-3 text-right font-bold ${tx.tipo === 'ingreso' ? 'text-green-600' : 'text-red-500'}`}>
                          {tx.tipo === 'ingreso' ? '+' : '-'}{tx.monto.toFixed(2)} €
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {parsedTransactions.length > 100 && (
                  <div className="p-3 bg-slate-50 text-center text-xs font-bold text-slate-500">
                    Mostrando las primeras 100 filas de {parsedTransactions.length}...
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {step === 3 && (
            <div className="p-4 border-t border-slate-100 bg-white flex justify-between items-center flex-shrink-0">
               <button onClick={() => setStep(2)} className="text-slate-500 font-bold hover:text-slate-800 px-4 py-2 rounded-xl transition-colors">Volver</button>
               <button 
                  onClick={handleImport} 
                  disabled={loading || parsedTransactions.filter(t => t.selected).length === 0} 
                  className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-bold hover:bg-emerald-700 transition-all disabled:opacity-50 flex items-center gap-2 shadow-lg shadow-emerald-200"
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle size={20} />}
                  Importar {parsedTransactions.filter(t => t.selected).length} Registros
               </button>
            </div>
        )}
      </div>
    </div>
  );
}