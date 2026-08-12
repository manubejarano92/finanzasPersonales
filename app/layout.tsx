import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import Sidebar from "@/components/Sidebar";
import { GlobalProvider } from "@/context/GlobalContext"; // <--- 1. IMPORTAMOS EL CONTEXTO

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
      <body className={`${inter.className} bg-slate-50 flex h-screen overflow-hidden`}>
        
        {/* 2. ENVOLVEMOS LA APLICACIÓN */}
        <GlobalProvider>
            
          <aside className="w-64 hidden md:block border-r border-slate-200 bg-white flex-shrink-0">
            <Sidebar />
          </aside>

          <main className="flex-1 overflow-y-auto relative">
            {children}
          </main>
          
        </GlobalProvider>
        
      </body>
    </html>
  );
}