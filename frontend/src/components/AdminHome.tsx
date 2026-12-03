import { useEffect, useState } from 'react';
import { ArrowRight, Layers, MessageSquare, Store, Utensils, Users } from 'lucide-react';
import type { AdminTab } from './AdminDashboard.tsx';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { AdminStats } from '../types/index.ts';

interface AdminHomeProps {
  onOpenDashboard: (tab?: AdminTab) => void;
}

export function AdminHome({ onOpenDashboard }: AdminHomeProps) {
  const { user } = useAuth();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    apiFetch<{ stats: AdminStats }>('/api/admin/stats')
      .then((response) => {
        if (active) setStats(response.stats);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Gagal memuat ringkasan admin.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const metrics = stats
    ? [
        { tab: 'places' as const, label: 'Usaha Seblak', value: stats.places, icon: <Store className="h-5 w-5" /> },
        { tab: 'menus' as const, label: 'Daftar Menu', value: stats.menus, icon: <Utensils className="h-5 w-5" /> },
        { tab: 'categories' as const, label: 'Kategori', value: stats.categories, icon: <Layers className="h-5 w-5" /> },
        { tab: 'reviews' as const, label: 'Total Ulasan', value: stats.reviews, icon: <MessageSquare className="h-5 w-5" /> },
        { tab: 'users' as const, label: 'Pengguna', value: stats.users, icon: <Users className="h-5 w-5" /> },
      ]
    : [];

  return (
    <main className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6">
      <section className="rounded-2xl border border-[#FED7AA] bg-gradient-to-br from-white to-[#FFF7ED] p-6 sm:p-8">
        <p className="text-sm font-semibold text-[#EA580C]">Beranda Admin</p>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#1F2937] sm:text-3xl">
          Selamat datang, {user?.full_name || 'Admin'}
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#4B5563]">
          Pantau ringkasan data SELBOC dan lanjutkan pengelolaan tempat, menu, topping, kategori,
          ulasan, serta pengguna.
        </p>
        <button
          type="button"
          onClick={() => onOpenDashboard()}
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#F97316] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#EA580C]"
        >
          Kelola Data
          <ArrowRight className="h-4 w-4" />
        </button>
      </section>

      <section className="mt-7">
        <h2 className="font-display text-lg font-bold text-[#1F2937]">Ringkasan Sistem</h2>
        {error ? (
          <p role="alert" className="mt-3 rounded-xl border border-[#FECACA] bg-white p-4 text-sm text-[#DC2626]">
            {error}
          </p>
        ) : loading ? (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className="h-24 animate-pulse rounded-xl bg-[#FEF3C7]" />
            ))}
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
            {metrics.map((metric) => (
              <button
                key={metric.tab}
                type="button"
                onClick={() => onOpenDashboard(metric.tab)}
                aria-label={`Buka pengelolaan ${metric.label}`}
                className="w-full rounded-xl border border-[#FDE68A] bg-white p-4 text-left transition-colors hover:border-[#F97316] hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
              >
                <div className="flex items-center justify-between text-[#F97316]">
                  <span className="text-xs font-medium text-[#6B7280]">{metric.label}</span>
                  {metric.icon}
                </div>
                <div className="mt-2 font-mono-num text-2xl font-bold text-[#1F2937]">
                  {metric.value}
                </div>
              </button>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
