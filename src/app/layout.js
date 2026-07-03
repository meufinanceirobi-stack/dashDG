import "./globals.css";

export const metadata = {
  title: "Dashboard Financeiro - Beleza & Estética",
  description: "Dashboard premium para análise de vendas, DRE e performance financeira de centros de beleza, barbearias e clínicas de estética.",
  robots: "noindex, nofollow" // Prevents indexing of private financial dashboard
};

export default function RootLayout({ children }) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
