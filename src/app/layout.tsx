import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "ATS Resume Score Analyzer & Career Copilot",
  description: "Optimize your resume for ATS and track your career application history.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
        <header className="bg-slate-900 text-white sticky top-0 z-50 shadow-sm">
          <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <Link href="/" className="font-bold text-lg sm:text-xl tracking-tight text-indigo-400">
              Career Copilot
            </Link>
            <div className="flex items-center space-x-3 sm:space-x-6 text-sm font-medium">
              <Link href="/" className="hover:text-indigo-300 transition-colors">
                Home
              </Link>
              <Link href="/analyzer" className="hover:text-indigo-300 transition-colors">
                Analyzer
              </Link>
              <Link href="/history" className="hover:text-indigo-300 transition-colors">
                History
              </Link>
              <Link href="/health" className="hover:text-indigo-300 transition-colors">
                Health
              </Link>
            </div>
          </nav>
        </header>
        <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
          {children}
        </main>
        <footer className="border-t border-slate-200 bg-white py-4 text-center text-xs text-slate-500">
          © {new Date().getFullYear()} ATS Resume Score Analyzer & Career Copilot
        </footer>
      </body>
    </html>
  );
}
