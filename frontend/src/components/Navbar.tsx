import {
  Flame,
  Heart,
  Home,
  Layers,
  LogOut,
  Map,
  Menu,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';

export type ActiveTab = 'explore' | 'nearest' | 'favorites' | 'guide' | 'admin-home' | 'admin';

interface NavbarProps {
  activeTab: ActiveTab;
  onChangeTab: (tab: ActiveTab) => void;
  onOpenAuth: () => void;
}

export function Navbar({ activeTab, onChangeTab, onOpenAuth }: NavbarProps) {
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSelect = (tab: ActiveTab) => {
    onChangeTab(tab);
    setMobileMenuOpen(false);
  };

  if (user?.role === 'admin') {
    const adminNavItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
      { id: 'admin-home', label: 'Beranda Admin', icon: <Home className="w-4 h-4" /> },
      { id: 'explore', label: 'Jelajah Peta', icon: <Map className="w-4 h-4" /> },
      { id: 'nearest', label: 'Terdekat', icon: <Map className="w-4 h-4" /> },
      { id: 'favorites', label: 'Favorit', icon: <Heart className="w-4 h-4" /> },
      {
        id: 'admin',
        label: 'Dashboard Admin',
        icon: <Layers className="w-4 h-4" />,
      },
    ];

    return (
      <>
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col border-r border-[#FED7AA] bg-white lg:flex">
          <button
            type="button"
            onClick={() => handleSelect('admin-home')}
            className="flex h-16 items-center gap-2 border-b border-[#FEF3C7] px-6 text-left"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F97316] text-white">
              <Flame className="w-4 h-4" />
            </span>
            <span className="font-display text-lg font-extrabold tracking-tight text-[#1F2937]">
              SELBOC
            </span>
          </button>

          <nav className="flex-1 space-y-1 px-3 py-5">
            {adminNavItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors ${
                  activeTab === item.id
                    ? 'bg-[#FFF7ED] text-[#EA580C]'
                    : 'text-[#4B5563] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="border-t border-[#FEF3C7] p-4">
            <div className="mb-3 flex items-center gap-2 text-sm text-[#1F2937]">
              <UserIcon className="w-4 h-4 shrink-0 text-[#F97316]" />
              <span className="min-w-0 truncate font-medium">{user.full_name}</span>
              <span className="shrink-0 text-xs font-semibold text-[#DC2626]">Admin</span>
            </div>
            <button
              type="button"
              onClick={() => logout()}
              className="inline-flex w-full items-center gap-2 rounded-lg bg-[#FEF2F2] px-3 py-2 text-xs font-semibold text-[#DC2626] transition-colors hover:bg-[#FEE2E2]"
              title="Keluar dari akun"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </aside>

        <header className="sticky top-0 z-40 border-b border-[#FED7AA] bg-white lg:hidden">
          <div className="flex h-16 items-center justify-between gap-3 px-4">
            <button
              type="button"
              onClick={() => handleSelect('admin-home')}
              className="flex items-center gap-2 text-left"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F97316] text-white">
                <Flame className="w-4 h-4" />
              </span>
              <span className="font-display text-lg font-extrabold tracking-tight text-[#1F2937]">
                SELBOC
              </span>
            </button>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => logout()}
                className="rounded-lg bg-[#FEF2F2] p-2 text-[#DC2626]"
                aria-label="Keluar dari akun"
              >
                <LogOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((isOpen) => !isOpen)}
                className="rounded-lg p-2 text-[#4B5563] hover:bg-[#FFF7ED]"
                aria-label="Menu Navigasi"
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>
          {mobileMenuOpen && (
            <nav className="space-y-1 border-t border-[#FEF3C7] px-4 py-3">
              {adminNavItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium ${
                    activeTab === item.id
                      ? 'bg-[#FFF7ED] text-[#EA580C]'
                      : 'text-[#4B5563] hover:bg-[#FFFBEB]'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          )}
        </header>
      </>
    );
  }

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'explore', label: 'Jelajah Peta' },
    { id: 'nearest', label: 'Terdekat' },
    { id: 'favorites', label: 'Favorit' },
    { id: 'guide', label: 'Panduan' },
  ];

  return (
    <header className="sticky top-0 z-40 h-16 bg-white border-b border-[#FED7AA]">
      <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Brand Title */}
        <button
          type="button"
          onClick={() => handleSelect('explore')}
          className="flex items-center gap-2 text-left whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded-md"
        >
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#F97316] text-white">
            <Flame className="w-4 h-4" />
          </span>
          <span className="font-display text-lg font-extrabold tracking-tight text-[#1F2937]">
            SELBOC
          </span>
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav className="hidden md:flex items-center gap-6">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelect(item.id)}
                className={`relative py-2 text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-[#EA580C]'
                    : 'text-[#4B5563] hover:text-[#1F2937]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-0.5 bg-[#F97316] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden sm:flex items-center gap-2 text-sm text-[#1F2937]">
                <UserIcon className="w-4 h-4 text-[#F97316]" />
                <span className="font-medium max-w-[140px] truncate">{user.full_name}</span>
              </div>
              <button
                type="button"
                onClick={() => logout()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#DC2626] bg-[#FEF2F2] hover:bg-[#FEE2E2] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Keluar dari akun"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Masuk
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="md:hidden p-2 rounded-lg text-[#4B5563] hover:bg-[#FFF7ED]"
            aria-label="Menu Navigasi"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Dropdown Navigation */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-white border-b border-[#FED7AA] px-4 py-3 space-y-1 shadow-md">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium ${
                activeTab === item.id
                  ? 'bg-[#FFF7ED] text-[#EA580C]'
                  : 'text-[#4B5563] hover:bg-[#FFFBEB]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
