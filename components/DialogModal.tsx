"use client";

import { X, AlertTriangle, CheckCircle, Info, HelpCircle } from "lucide-react";

interface Props {
  isOpen: boolean;
  type: "confirm" | "success" | "error" | "info"; // Tipo de mensaje
  title: string;
  message: string;
  onClose: () => void;
  onConfirm?: () => void; // Solo para tipo 'confirm'
  loading?: boolean;
}

export default function DialogModal({ isOpen, type, title, message, onClose, onConfirm, loading }: Props) {
  if (!isOpen) return null;

  // Configuración visual según el tipo
  const configs = {
    confirm: {
      icon: HelpCircle,
      color: "text-blue-600 bg-blue-50",
      btnColor: "bg-blue-600 hover:bg-blue-700",
      btnText: "Confirmar",
      showCancel: true
    },
    success: {
      icon: CheckCircle,
      color: "text-green-600 bg-green-50",
      btnColor: "bg-green-600 hover:bg-green-700",
      btnText: "Entendido",
      showCancel: false
    },
    error: {
      icon: AlertTriangle,
      color: "text-red-600 bg-red-50",
      btnColor: "bg-slate-800 hover:bg-slate-900",
      btnText: "Cerrar",
      showCancel: false
    },
    info: {
      icon: Info,
      color: "text-slate-600 bg-slate-100",
      btnColor: "bg-blue-600 hover:bg-blue-700",
      btnText: "Aceptar",
      showCancel: false
    }
  };

  const config = configs[type];
  const Icon = config.icon;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden zoom-in-95 border border-slate-100">
        
        <div className="p-6 text-center">
          {/* ICONO */}
          <div className={`mx-auto w-16 h-16 rounded-full flex items-center justify-center mb-4 ${config.color}`}>
            <Icon size={32} />
          </div>

          {/* TEXTO */}
          <h3 className="text-xl font-bold text-slate-800 mb-2">{title}</h3>
          <p className="text-slate-500 text-sm leading-relaxed mb-6">
            {message}
          </p>

          {/* BOTONES */}
          <div className="flex gap-3 justify-center">
            {config.showCancel && (
              <button 
                onClick={onClose}
                disabled={loading}
                className="flex-1 py-2.5 px-4 rounded-xl border border-slate-200 text-slate-600 font-medium hover:bg-slate-50 transition-colors disabled:opacity-50"
              >
                Cancelar
              </button>
            )}
            
            <button 
              onClick={() => {
                if (onConfirm) onConfirm();
                else onClose();
              }}
              disabled={loading}
              className={`flex-1 py-2.5 px-4 rounded-xl text-white font-bold transition-colors shadow-sm disabled:opacity-50 ${config.btnColor}`}
            >
              {loading ? "Procesando..." : config.btnText}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}