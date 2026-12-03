import { useEffect, useState } from 'react';
import { Heart, MapPin, Star, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import { apiFetch } from '../lib/api.ts';
import type { FavoriteItem } from '../types/index.ts';

interface FavoritesViewProps {
  onOpenAuth: () => void;
  onSelectPlaceOnMap: (placeId: number) => void;
}

export function FavoritesView({ onOpenAuth, onSelectPlaceOnMap }: FavoritesViewProps) {
  const { user } = useAuth();
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(false);

  const loadFavorites = () => {
    if (!user) return;
    setLoading(true);
    apiFetch<{ favorites: FavoriteItem[] }>('/api/favorites')
      .then((res) => setFavorites(res.favorites))
      .catch(() => setFavorites([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFavorites();
  }, [user]);

  const handleRemove = async (placeId: number) => {
    await apiFetch(`/api/favorites/${placeId}`, { method: 'DELETE' });
    setFavorites((prev) => prev.filter((f) => f.place_id !== placeId));
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto my-12 px-4">
        <div className="bg-white rounded-2xl border border-[#FDE68A] p-8 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-[#FEF2F2] text-[#DC2626]">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="font-display text-xl font-bold text-[#1F2937]">
            Simpan Tempat Seblak Favoritmu
          </h2>
          <p className="text-sm text-[#4B5563]">
            Masuk dengan nomor HP untuk menyimpan daftar tempat seblak langganan di Kota Pangkalpinang dan memberi ulasan.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
          >
            Masuk atau Daftar
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#1F2937]">Tempat Seblak Favorit</h1>
          <p className="text-sm text-[#4B5563] mt-1">
            Daftar usaha seblak yang disimpan oleh {user.full_name}.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-40 rounded-xl bg-[#FEF3C7] animate-pulse" />
          ))}
        </div>
      ) : favorites.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#FDE68A] p-8 text-center space-y-3">
          <p className="text-sm text-[#4B5563]">
            Anda belum menyimpan tempat seblak favorit. Klik ikon hati pada kartu tempat seblak di peta untuk menyimpannya.
          </p>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favorites.map((fav) => (
            <div
              key={fav.favorite_id}
              className="bg-white rounded-xl border border-[#FDE68A] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-display font-bold text-base text-[#1F2937] leading-snug">
                    {fav.place_name}
                  </h3>
                  <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-[#F97316]">
                    <Star className="w-3.5 h-3.5 fill-[#F97316]" />
                    {fav.avg_rating > 0 ? Number(fav.avg_rating).toFixed(1) : 'Baru'}
                  </span>
                </div>
                <p className="text-xs text-[#4B5563] flex items-start gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#F97316] shrink-0 mt-0.5" />
                  <span>{fav.address}</span>
                </p>
                {fav.opening_hours && (
                  <p className="text-xs text-[#6B7280]">{fav.opening_hours}</p>
                )}
              </div>

              <div className="pt-3 border-t border-[#FEF3C7] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onSelectPlaceOnMap(fav.place_id)}
                  className="px-3 py-1.5 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Lihat di Peta
                </button>
                <button
                  type="button"
                  onClick={() => handleRemove(fav.place_id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Hapus</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
