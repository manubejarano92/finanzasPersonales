import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar"; // <--- 1. IMPORTAR

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "Mi App de Finanzas",
  description: "Control de gastos personal",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={inter.className}>
        <div className="flex min-h-screen bg-slate-50">
          
          {/* 2. MENÚ LATERAL (FIJO A LA IZQUIERDA) */}
          <Sidebar />

          {/* 3. CONTENIDO PRINCIPAL (A LA DERECHA) */}
          {/* Añadimos margin-left (ml-64) para dejar hueco al menú */}
          <main className="flex-1 ml-64">
            {children}
          </main>
          
        </div>
      </body>
    </html>
  );
}