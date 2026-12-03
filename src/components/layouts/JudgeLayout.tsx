import { ClipboardCheck, LayoutDashboard, LogOut, Menu, Users, X } from 'lucide-react';
import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { BrandMark } from '../ui/BrandMark';

interface JudgeLayoutProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

const JUDGE_NAV = [
  { to: '/judge/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/judge/teams', label: 'Participating Teams', icon: Users },
  { to: '/judge/evaluations', label: 'My Evaluations', icon: ClipboardCheck },
];

export function JudgeLayout({ title, subtitle, actions, children }: JudgeLayoutProps) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/judge/login');
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#421C70] text-white">
      <div className="px-6 py-6 border-b border-white/10 flex items-center justify-between">
        <BrandMark variant="light" size="md" />
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden min-h-[40px] min-w-[40px] rounded-xl flex items-center justify-center text-white/80 hover:bg-white/10 cursor-pointer"
          aria-label="Close navigation menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="px-5 pt-5">
        <div className="rounded-2xl bg-[#301052] px-4 py-3 border border-[#7134AC]/40">
          <p className="text-xs font-medium text-[#BDA9D4]">Authenticated Evaluator</p>
          <p className="text-lg font-extrabold text-[#E3EF70] mt-0.5">{user?.displayName || 'Judge'}</p>
        </div>
      </div>

      <nav className="flex-1 px-4 py-5 space-y-1.5" aria-label="Judge navigation">
        {JUDGE_NAV.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setDrawerOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-2xl text-sm transition-all whitespace-nowrap ${
                  isActive
                    ? 'bg-[#E3EF70] text-[#301052] font-bold shadow-sm'
                    : 'text-[#F0E8FA]/90 hover:bg-[#58259A] hover:text-white font-medium'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <div className="px-3 py-2 rounded-2xl bg-[#301052]/60">
          <p className="text-xs font-bold text-white truncate">{user?.displayName}</p>
          <p className="text-xs text-[#BDA9D4] truncate">{user?.email}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[42px] px-4 rounded-2xl bg-white/10 hover:bg-white/15 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F0E8FA] flex">
      <aside className="hidden lg:block w-[264px] shrink-0 sticky top-0 h-screen">
        {navContent}
      </aside>

      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#301052]/60 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full z-10 shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-[#BDA9D4]/30 px-4 sm:px-8 py-4">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden min-h-[42px] min-w-[42px] rounded-xl bg-[#F0E8FA] text-[#421C70] flex items-center justify-center cursor-pointer"
                aria-label="Open navigation menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#301052] tracking-tight truncate">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-xs sm:text-sm text-[#421C70]/75 truncate mt-0.5">{subtitle}</p>
                )}
              </div>
            </div>
            {actions && <div className="flex items-center gap-2.5 shrink-0 flex-wrap">{actions}</div>}
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-6 sm:py-8">
          <div className="max-w-7xl mx-auto">{children}</div>
        </main>
      </div>
    </div>
  );
}
