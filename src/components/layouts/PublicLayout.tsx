import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BrandMark } from '../ui/BrandMark';

interface PublicLayoutProps {
  children: React.ReactNode;
  minimal?: boolean;
}

export function PublicLayout({ children, minimal = false }: PublicLayoutProps) {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-[#F0E8FA] flex flex-col">
      <header className="sticky top-0 z-30 bg-[#421C70] text-white border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-6">
          <Link to="/" className="shrink-0">
            <BrandMark variant="light" size="md" />
          </Link>

          {!minimal && (
            <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#F0E8FA]" aria-label="Primary navigation">
              <Link
                to="/"
                className={`whitespace-nowrap shrink-0 hover:text-[#E3EF70] transition-colors ${
                  location.pathname === '/' ? 'text-[#E3EF70] font-semibold' : ''
                }`}
              >
                Event Overview
              </Link>
              <Link
                to="/register"
                className={`whitespace-nowrap shrink-0 hover:text-[#E3EF70] transition-colors ${
                  location.pathname === '/register' ? 'text-[#E3EF70] font-semibold' : ''
                }`}
              >
                Team Registration
              </Link>
              <Link
                to="/judge/login"
                className="whitespace-nowrap shrink-0 hover:text-[#E3EF70] transition-colors"
              >
                Judge Portal
              </Link>
              <Link
                to="/admin/login"
                className="whitespace-nowrap shrink-0 hover:text-[#E3EF70] transition-colors"
              >
                Admin Centre
              </Link>
            </nav>
          )}

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/register"
              className="min-h-[40px] px-5 py-2 rounded-full bg-[#E3EF70] text-[#301052] text-xs sm:text-sm font-bold hover:bg-[#d7e556] transition-colors whitespace-nowrap shrink-0 inline-flex items-center"
            >
              Register Team
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-[#301052] text-[#BDA9D4] py-6 px-4 sm:px-8 mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
          <p className="font-semibold text-white">DATA NOVA · Project Presentation Event</p>
          <div className="flex items-center gap-5">
            <Link to="/register" className="hover:text-[#E3EF70] transition-colors">
              Registration
            </Link>
            <Link to="/judge/login" className="hover:text-[#E3EF70] transition-colors">
              Judge Portal
            </Link>
            <Link to="/admin/login" className="hover:text-[#E3EF70] transition-colors">
              Admin Command Centre
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
