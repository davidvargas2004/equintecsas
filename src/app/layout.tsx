import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Equintec | ERP Operativo",
  description: "Plataforma operativa y financiera de Equintec S.A.S.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
