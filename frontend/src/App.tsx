import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Flame,
  LocateFixed,
  MapPin,
  RotateCcw,
  Search,
  Sparkles,
  Star,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext.tsx';
import { apiFetch } from './lib/api.ts';
import {
  formatDistance,
  formatRupiah,
  PANGKALPINANG_LANDMARKS,
  SPICY_LEVEL_OPTIONS,
} from './lib/format.ts';
import { Navbar, type ActiveTab } from './components/Navbar.tsx';
import { SeblakMap } from './components/SeblakMap.tsx';
import { PlaceCard } from './components/PlaceCard.tsx';
import { PlaceDetailDrawer } from './components/PlaceDetailDrawer.tsx';
import { AuthModal } from './components/AuthModal.tsx';
import { FavoritesView } from './components/FavoritesView.tsx';
import { GuideView } from './components/GuideView.tsx';
import { AdminDashboard, type AdminTab } from './components/AdminDashboard.tsx';
import { AdminHome } from './components/AdminHome.tsx';
import type { SeblakCategory, SeblakPlace, UserLocation } from './types/index.ts';

function SelbocContent() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-[#FFFBEB] text-[#1F2937]">
        <div className="flex items-center gap-3" role="status" aria-live="polite">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-[#F97316] text-white">
            <Flame className="w-5 h-5" />
          </span>
          <span className="text-sm font-medium">Memeriksa sesi...</span>
        </div>
      </main>
    );
  }

  if (!user) {
    return (
      <AuthModal
        open
        fullScreen
        onClose={() => undefined}
      />
    );
  }

  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<ActiveTab>(
    user?.role === 'admin' ? 'admin-home' : 'explore'
  );
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('places');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  // User geolocation / reference point (defaults to Alun-Alun Taman Merdeka Pangkalpinang)
  const [userLocation, setUserLocation] = useState<UserLocation>(PANGKALPINANG_LANDMARKS[0]);
  const [locating, setLocating] = useState(false);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(null);
  const [selectedSpicyLevel, setSelectedSpicyLevel] = useState<string>('');
  const [radiusKm, setRadiusKm] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'nearest' | 'rating' | 'name'>('nearest');

  // Data
  const [categories, setCategories] = useState<SeblakCategory[]>([]);
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [loadingPlaces, setLoadingPlaces] = useState(true);
  const [selectedPlaceId, setSelectedPlaceId] = useState<number | null>(null);
  const [detailPlaceId, setDetailPlaceId] = useState<number | null>(null);

  // Toast Notification
  const [toast, setToast] = useState<{ text: string; isError?: boolean } | null>(null);

  const showToast = useCallback((text: string, isError = false) => {
    setToast({ text, isError });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  }, []);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await apiFetch<{ categories: SeblakCategory[] }>('/api/categories');
      setCategories(res.categories);
    } catch {
      // ignore transient
    }
  }, []);

  const fetchPlaces = useCallback(async () => {
    setLoadingPlaces(true);
    try {
      const params = new URLSearchParams();
      params.set('lat', String(userLocation.lat));
      params.set('lng', String(userLocation.lng));
      params.set('sort', sortBy);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (selectedCategoryId) params.set('categoryId', String(selectedCategoryId));
      if (selectedSpicyLevel) params.set('spicyLevel', selectedSpicyLevel);
      if (radiusKm) params.set('radius', String(radiusKm));

      const res = await apiFetch<{ places: SeblakPlace[] }>(`/api/places?${params.toString()}`);
      setPlaces(res.places);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memuat data peta seblak.', true);
    } finally {
      setLoadingPlaces(false);
    }
  }, [userLocation.lat, userLocation.lng, sortBy, searchQuery, selectedCategoryId, selectedSpicyLevel, radiusKm, showToast]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchPlaces();
  }, [fetchPlaces, user]);

  // Nearest place ID across currently returned places
  const nearestPlace = useMemo(() => {
    if (places.length === 0) return null;
    return [...places].sort(
      (a, b) => (a.distance_meters ?? Number.MAX_SAFE_INTEGER) - (b.distance_meters ?? Number.MAX_SAFE_INTEGER)
    )[0];
  }, [places]);

  const topNearestPlaces = useMemo(() => {
    return [...places]
      .sort(
        (a, b) =>
          (a.distance_meters ?? Number.MAX_SAFE_INTEGER) -
          (b.distance_meters ?? Number.MAX_SAFE_INTEGER)
      )
      .slice(0, 3);
  }, [places]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      showToast('Browser tidak mendukung Geolocation API. Silakan klik titik di peta.', true);
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          label: 'Lokasi GPS Anda Saat Ini',
        });
        setSortBy('nearest');
        setLocating(false);
        showToast('Lokasi Anda berhasil terdeteksi. Jarak diperbarui.');
      },
      () => {
        setLocating(false);
        showToast(
          'Izin lokasi ditolak atau tidak tersedia. Klik peta atau pilih titik acuan Pangkalpinang.',
          true
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleToggleFavorite = async (place: SeblakPlace) => {
    if (!user) {
      setAuthModalOpen(true);
      showToast('Masuk dengan nomor HP untuk menyimpan favorit.');
      return;
    }
    try {
      if (place.is_favorite) {
        await apiFetch(`/api/favorites/${place.place_id}`, { method: 'DELETE' });
        showToast(`"${place.place_name}" dihapus dari favorit.`);
      } else {
        await apiFetch(`/api/favorites/${place.place_id}`, { method: 'POST' });
        showToast(`"${place.place_name}" disimpan ke favorit.`);
      }
      setPlaces((prev) =>
        prev.map((p) =>
          p.place_id === place.place_id ? { ...p, is_favorite: !p.is_favorite } : p
        )
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal memperbarui favorit.', true);
    }
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId(null);
    setSelectedSpicyLevel('');
    setRadiusKm(null);
    setSortBy('nearest');
  };

  const handleTabChange = (tab: ActiveTab) => {
    if ((tab === 'admin' || tab === 'admin-home') && user?.role !== 'admin') {
      return;
    }
    setActiveTab(tab);
    if (tab === 'nearest') {
      setSortBy('nearest');
    }
  };

  const isSplitScreen = activeTab === 'explore' || activeTab === 'nearest';
  const isAdmin = user?.role === 'admin';

  return (
    <div className={`min-h-screen flex flex-col bg-[#FFFBEB] text-[#1F2937] ${isAdmin ? 'lg:pl-64' : ''}`}>
      <Navbar
        activeTab={activeTab}
        onChangeTab={handleTabChange}
        onOpenAuth={() => setAuthModalOpen(true)}
      />

      {isSplitScreen && (
        <main className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto">
          {/* LEFT PANEL: Search, Filters, Nearest Recommendations & Place List */}
          <aside className={`w-full lg:w-[470px] xl:w-[510px] shrink-0 border-r border-[#FED7AA] bg-[#FFFBEB] ${isAdmin ? 'lg:h-screen' : 'lg:h-[calc(100vh-64px)]'} lg:overflow-y-auto selboc-scroll p-4 sm:p-5 space-y-5`}>
            {/* Editorial Intro */}
            <div className="space-y-1">
              <h1 className="font-display text-xl font-bold text-[#1F2937] leading-snug">
                {activeTab === 'nearest'
                  ? 'Rekomendasi Seblak Terdekat di Pangkalpinang'
                  : 'Peta Kuliner Seblak Kota Pangkalpinang'}
              </h1>
              <p className="text-xs text-[#4B5563]">
                Temukan seblak kuah, prasmanan, hingga seafood terdekat berdasarkan koordinat SRID 4326.
              </p>
            </div>

            {/* User Location & Radius Box */}
            <section className="bg-white rounded-xl border border-[#FDE68A] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-[#EA580C]">Titik Lokasi Pencarian</div>
                  <div className="text-xs font-medium text-[#1F2937] truncate">{userLocation.label}</div>
                </div>
                <button
                  type="button"
                  onClick={handleUseMyLocation}
                  disabled={locating}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LocateFixed className="w-3.5 h-3.5" />
                  <span>{locating ? 'Mencari...' : 'Gunakan Lokasi Saya'}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <select
                  aria-label="Pilih titik acuan Pangkalpinang"
                  value={
                    PANGKALPINANG_LANDMARKS.some(
                      (l) => l.lat === userLocation.lat && l.lng === userLocation.lng
                    )
                      ? `${userLocation.lat},${userLocation.lng}`
                      : 'custom'
                  }
                  onChange={(e) => {
                    const found = PANGKALPINANG_LANDMARKS.find(
                      (l) => `${l.lat},${l.lng}` === e.target.value
                    );
                    if (found) setUserLocation(found);
                  }}
                  className="text-xs rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-2 text-[#1F2937] focus:outline-none focus:border-[#F97316]"
                >
                  <option value="custom" disabled>
                    Titik Peta Kustom ({userLocation.lat.toFixed(3)}, {userLocation.lng.toFixed(3)})
                  </option>
                  {PANGKALPINANG_LANDMARKS.map((lm) => (
                    <option key={lm.label} value={`${lm.lat},${lm.lng}`}>
                      {lm.label}
                    </option>
                  ))}
                </select>

                <div className="flex items-center gap-1 p-1 bg-[#FEF3C7] rounded-lg">
                  {[
                    { label: 'Semua', value: null },
                    { label: '1 km', value: 1 },
                    { label: '3 km', value: 3 },
                    { label: '5 km', value: 5 },
                  ].map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      onClick={() => setRadiusKm(r.value)}
                      className={`flex-1 py-1 text-[11px] font-semibold rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        radiusKm === r.value
                          ? 'bg-white text-[#DC2626] shadow-sm'
                          : 'text-[#4B5563] hover:text-[#1F2937]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* Search & Filters */}
            <section className="space-y-3">
              <div className="relative">
                <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama warung, jalan, atau menu seblak..."
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-xl border border-[#FDE68A] bg-white focus:outline-none focus:border-[#F97316]"
                />
              </div>

              {/* Category Interactive Filter Buttons */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    selectedCategoryId === null
                      ? 'bg-[#F97316] text-white border-[#F97316]'
                      : 'bg-white text-[#4B5563] border-[#FDE68A] hover:border-[#F97316]'
                  }`}
                >
                  Semua Kategori
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.category_id}
                    type="button"
                    onClick={() =>
                      setSelectedCategoryId(
                        selectedCategoryId === cat.category_id ? null : cat.category_id
                      )
                    }
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedCategoryId === cat.category_id
                        ? 'bg-[#F97316] text-white border-[#F97316]'
                        : 'bg-white text-[#4B5563] border-[#FDE68A] hover:border-[#F97316]'
                    }`}
                  >
                    {cat.category_name}
                  </button>
                ))}
              </div>

              {/* Spicy Level & Sort */}
              <div className="flex items-center gap-2">
                <select
                  aria-label="Filter tingkat kepedasan"
                  value={selectedSpicyLevel}
                  onChange={(e) => setSelectedSpicyLevel(e.target.value)}
                  className="flex-1 text-xs rounded-lg border border-[#FDE68A] bg-white px-3 py-2 text-[#1F2937]"
                >
                  <option value="">Semua Level Pedas</option>
                  {SPICY_LEVEL_OPTIONS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      Level: {lvl}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Urutkan hasil"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'nearest' | 'rating' | 'name')}
                  className="flex-1 text-xs rounded-lg border border-[#FDE68A] bg-white px-3 py-2 text-[#1F2937]"
                >
                  <option value="nearest">Urutkan: Terdekat</option>
                  <option value="rating">Urutkan: Rating Tertinggi</option>
                  <option value="name">Urutkan: Nama A–Z</option>
                </select>
              </div>
            </section>

            {/* Rekomendasi Terdekat Untukmu */}
            {!loadingPlaces && topNearestPlaces.length > 0 && (
              <section className="bg-[#FFF7ED] rounded-xl border border-[#FED7AA] p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-[#DC2626]">
                    <Sparkles className="w-4 h-4" />
                    <span>Rekomendasi Terdekat Untukmu</span>
                  </div>
                  <span className="text-[11px] font-mono-num text-[#6B7280]">
                    {topNearestPlaces.length} terdekat
                  </span>
                </div>

                <div className="space-y-2">
                  {topNearestPlaces.map((p, idx) => (
                    <button
                      key={p.place_id}
                      type="button"
                      onClick={() => {
                        setSelectedPlaceId(p.place_id);
                        setDetailPlaceId(p.place_id);
                      }}
                      className="w-full text-left bg-white hover:border-[#F97316] border border-[#FDE68A] rounded-lg px-3 py-2 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono-num text-[11px] font-bold text-[#EA580C]">
                            0{idx + 1}.
                          </span>
                          <span className="font-semibold text-xs text-[#1F2937] truncate">
                            {p.place_name}
                          </span>
                          {idx === 0 && (
                            <span className="px-1.5 py-0.5 text-[10px] font-semibold bg-[#DC2626] text-white rounded">
                              Terdekat
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-[#6B7280] flex items-center gap-1.5 mt-0.5">
                          <span className="inline-flex items-center gap-0.5 font-mono-num">
                            <Star className="w-3 h-3 text-[#F97316] fill-[#F97316]" />
                            {p.avg_rating > 0 ? p.avg_rating.toFixed(1) : 'Baru'}
                          </span>
                          <span>·</span>
                          <span className="font-mono-num">
                            {p.min_price ? `Mulai ${formatRupiah(p.min_price)}` : 'Lihat menu'}
                          </span>
                        </div>
                      </div>
                      <span className="font-mono-num text-xs font-bold text-[#DC2626] shrink-0">
                        {formatDistance(p.distance_meters)}
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Full Directory List */}
            <section className="space-y-3 pb-4">
              <div className="flex items-center justify-between text-xs text-[#4B5563]">
                <span className="font-semibold text-[#1F2937]">
                  Daftar Tempat Seblak ({places.length})
                </span>
                {(searchQuery || selectedCategoryId || selectedSpicyLevel || radiusKm) && (
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="inline-flex items-center gap-1 text-[#DC2626] hover:underline font-medium cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset Filter</span>
                  </button>
                )}
              </div>

              {loadingPlaces ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4].map((i) => (
                    <div key={i} className="h-32 rounded-xl bg-[#FEF3C7] animate-pulse" />
                  ))}
                </div>
              ) : places.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#FDE68A] p-6 text-center space-y-3">
                  <MapPin className="w-8 h-8 text-[#F97316] mx-auto" />
                  <div className="text-sm font-semibold text-[#1F2937]">
                    Tidak ada tempat seblak yang cocok
                  </div>
                  <p className="text-xs text-[#6B7280]">
                    Coba perbesar radius jarak atau hapus sebagian filter kategori dan level pedas.
                  </p>
                  <button
                    type="button"
                    onClick={handleResetFilters}
                    className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                  >
                    Tampilkan Semua Tempat
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {places.map((place) => (
                    <PlaceCard
                      key={place.place_id}
                      place={place}
                      isNearest={nearestPlace?.place_id === place.place_id}
                      isSelected={selectedPlaceId === place.place_id}
                      onSelect={(p) => {
                        setSelectedPlaceId(p.place_id);
                        setDetailPlaceId(p.place_id);
                      }}
                      onToggleFavorite={handleToggleFavorite}
                    />
                  ))}
                </div>
              )}
            </section>
          </aside>

          {/* RIGHT PANEL: Interactive Leaflet OpenStreetMap */}
          <section className={`flex-1 min-h-[440px] bg-[#FEF3C7] ${isAdmin ? 'lg:h-screen lg:top-0' : 'lg:h-[calc(100vh-64px)] lg:top-16'} lg:sticky`}>
            <SeblakMap
              places={places}
              userLocation={userLocation}
              selectedPlaceId={selectedPlaceId}
              nearestPlaceId={nearestPlace?.place_id ?? null}
              radiusKm={radiusKm}
              onSelectPlace={(p) => {
                setSelectedPlaceId(p.place_id);
                setDetailPlaceId(p.place_id);
              }}
              onChangeUserLocation={(coords) => {
                setUserLocation(coords);
              }}
            />
          </section>
        </main>
      )}

      {activeTab === 'favorites' && (
        <main className="flex-1">
          <FavoritesView
            onOpenAuth={() => setAuthModalOpen(true)}
            onSelectPlaceOnMap={(placeId) => {
              setActiveTab('explore');
              setSelectedPlaceId(placeId);
              setDetailPlaceId(placeId);
            }}
          />
        </main>
      )}

      {activeTab === 'guide' && (
        <main className="flex-1">
          <GuideView />
        </main>
      )}

      {activeTab === 'admin-home' && isAdmin && (
        <main className="flex-1">
          <AdminHome
            onOpenDashboard={(tab = 'places') => {
              setAdminInitialTab(tab);
              setActiveTab('admin');
            }}
          />
        </main>
      )}

      {activeTab === 'admin' && (
        <main className="flex-1">
          <AdminDashboard
            initialTab={adminInitialTab}
            onDataChanged={() => {
              fetchPlaces();
              fetchCategories();
            }}
            onNotify={showToast}
          />
        </main>
      )}

      {/* Detail Drawer */}
      <PlaceDetailDrawer
        placeId={detailPlaceId}
        userLocation={userLocation}
        isNearest={nearestPlace?.place_id === detailPlaceId}
        onClose={() => setDetailPlaceId(null)}
        onToggleFavorite={handleToggleFavorite}
        onOpenAuth={() => setAuthModalOpen(true)}
        onReviewAdded={fetchPlaces}
      />

      {/* Auth Modal */}
      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(msg) => showToast(msg)}
      />

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-[60] max-w-sm px-4 py-3 rounded-xl shadow-lg border text-xs font-semibold flex items-center gap-2 ${
            toast.isError
              ? 'bg-[#DC2626] text-white border-[#B91C1C]'
              : 'bg-[#1F2937] text-white border-[#374151]'
          }`}
        >
          <Flame className="w-4 h-4 text-[#F97316] shrink-0" />
          <span>{toast.text}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <SelbocContent />
    </AuthProvider>
  );
}
