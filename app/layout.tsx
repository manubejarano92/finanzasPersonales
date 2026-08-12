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
      {/* 1. FLEX ROW: Pone el sidebar y el main uno al lado del otro */}
      <body className={`${inter.className} bg-slate-50 flex h-screen overflow-hidden`}>
        
        {/* SIDEBAR: Ancho fijo */}
        <aside className="w-64 hidden md:block border-r border-slate-200 bg-white flex-shrink-0">
          <Sidebar />
        </aside>

        {/* MAIN: Ocupa todo el espacio restante (flex-1) */}
        <main className="flex-1 overflow-y-auto relative">
           {/* IMPORTANTE: Quitamos cualquier 'container' o 'mx-auto' de aquí si lo hubiera */}
          {children}
        </main>
        
      </body>
    </html>
  );
}