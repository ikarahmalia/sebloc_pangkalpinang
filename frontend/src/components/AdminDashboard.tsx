import { useCallback, useEffect, useState } from 'react';
import {
  Edit3,
  Layers,
  MapPin,
  MessageSquare,
  Plus,
  ShieldAlert,
  Star,
  Store,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import { formatRupiah, SPICY_LEVEL_OPTIONS } from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import { AdminCoordinatePicker } from './AdminCoordinatePicker.tsx';
import type {
  AdminStats,
  PlaceReview,
  SeblakCategory,
  SeblakMenu,
  SeblakPlace,
  SeblakTopping,
  User,
} from '../types/index.ts';

export type AdminTab = 'places' | 'menus' | 'toppings' | 'categories' | 'reviews' | 'users';

interface PlaceCategoryRel {
  id: number;
  place_id: number;
  place_name: string;
  category_id: number;
  category_name: string;
}

interface AdminDashboardProps {
  onDataChanged: () => void;
  onNotify: (msg: string, isError?: boolean) => void;
  initialTab?: AdminTab;
}

export function AdminDashboard({ onDataChanged, onNotify, initialTab = 'places' }: AdminDashboardProps) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [places, setPlaces] = useState<SeblakPlace[]>([]);
  const [menus, setMenus] = useState<SeblakMenu[]>([]);
  const [toppings, setToppings] = useState<SeblakTopping[]>([]);
  const [categories, setCategories] = useState<SeblakCategory[]>([]);
  const [placeCategories, setPlaceCategories] = useState<PlaceCategoryRel[]>([]);
  const [reviews, setReviews] = useState<PlaceReview[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);

  // Place modal state
  const [placeModalOpen, setPlaceModalOpen] = useState(false);
  const [editingPlaceId, setEditingPlaceId] = useState<number | null>(null);
  const [placeForm, setPlaceForm] = useState({
    place_name: '',
    address: '',
    phone_number: '',
    opening_hours: '',
    description: '',
    latitude: -2.1291,
    longitude: 106.1138,
    category_ids: [] as number[],
  });

  // Menu modal state
  const [menuModalOpen, setMenuModalOpen] = useState(false);
  const [editingMenuId, setEditingMenuId] = useState<number | null>(null);
  const [menuForm, setMenuForm] = useState({
    place_id: 1,
    menu_name: '',
    price: 15000,
    spicy_level: 'Pedas',
    description: '',
  });
  const [menuFilterPlaceId, setMenuFilterPlaceId] = useState<number | 'all'>('all');

  // Topping modal state
  const [toppingModalOpen, setToppingModalOpen] = useState(false);
  const [editingToppingId, setEditingToppingId] = useState<number | null>(null);
  const [selectedToppingPlaceId, setSelectedToppingPlaceId] = useState(0);
  const [toppingForm, setToppingForm] = useState({
    place_id: 0,
    topping_name: '',
    price: 3000,
  });

  // Category modal state
  const [catModalOpen, setCatModalOpen] = useState(false);
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [catName, setCatName] = useState('');
  const [relPlaceId, setRelPlaceId] = useState<number>(1);
  const [relCatId, setRelCatId] = useState<number>(1);

  // Review modal state
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, review: '' });

  // User modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [userForm, setUserForm] = useState({
    full_name: '',
    phone_number: '',
    email: '',
    role: 'user' as 'admin' | 'user',
    password: '',
  });

  const loadAllAdminData = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, pRes, mRes, tRes, cRes, pcRes, rRes, uRes] = await Promise.all([
        apiFetch<{ stats: AdminStats }>('/api/admin/stats'),
        apiFetch<{ places: SeblakPlace[] }>('/api/admin/places'),
        apiFetch<{ menus: SeblakMenu[] }>('/api/admin/menus'),
        apiFetch<{ toppings: SeblakTopping[] }>('/api/admin/toppings'),
        apiFetch<{ categories: SeblakCategory[] }>('/api/admin/categories'),
        apiFetch<{ place_categories: PlaceCategoryRel[] }>('/api/admin/place-categories'),
        apiFetch<{ reviews: PlaceReview[] }>('/api/admin/reviews'),
        apiFetch<{ users: User[] }>('/api/admin/users'),
      ]);
      setStats(sRes.stats);
      setPlaces(pRes.places);
      setMenus(mRes.menus);
      setToppings(tRes.toppings);
      setCategories(cRes.categories);
      setPlaceCategories(pcRes.place_categories);
      setReviews(rRes.reviews);
      setUsers(uRes.users);

      const prasmananCategoryId = cRes.categories.find(
        (category) => category.category_name.toLowerCase() === 'seblak prasmanan'
      )?.category_id;
      const prasmananPlaces = prasmananCategoryId
        ? pRes.places.filter((place) => place.category_ids?.includes(prasmananCategoryId))
        : [];
      setSelectedToppingPlaceId((prev) =>
        prasmananPlaces.some((place) => place.place_id === prev)
          ? prev
          : prasmananPlaces[0]?.place_id || 0
      );

      if (pRes.places.length > 0) {
        setRelPlaceId((prev) => (pRes.places.some((p) => p.place_id === prev) ? prev : pRes.places[0].place_id));
      }
      if (cRes.categories.length > 0) {
        setRelCatId((prev) =>
          cRes.categories.some((c) => c.category_id === prev) ? prev : cRes.categories[0].category_id
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memuat data admin.', true);
    } finally {
      setLoading(false);
    }
  }, [onNotify]);

  useEffect(() => {
    if (user?.role === 'admin') {
      loadAllAdminData();
    }
  }, [user, loadAllAdminData]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-xl mx-auto my-12 px-4">
        <div className="bg-white rounded-2xl border border-[#FECACA] p-8 text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-[#DC2626] mx-auto" />
          <h2 className="font-display text-xl font-bold text-[#1F2937]">Akses Terbatas Admin</h2>
          <p className="text-sm text-[#4B5563]">
            Halaman ini hanya tersedia untuk akun dengan peran Administrator.
          </p>
        </div>
      </div>
    );
  }

  // Place Handlers
  const openCreatePlace = () => {
    setEditingPlaceId(null);
    setPlaceForm({
      place_name: '',
      address: '',
      phone_number: '',
      opening_hours: '10:00 - 22:00 WIB',
      description: '',
      latitude: -2.1291,
      longitude: 106.1138,
      category_ids: categories[0] ? [categories[0].category_id] : [],
    });
    setPlaceModalOpen(true);
  };

  const openEditPlace = (p: SeblakPlace) => {
    setEditingPlaceId(p.place_id);
    setPlaceForm({
      place_name: p.place_name,
      address: p.address,
      phone_number: p.phone_number || '',
      opening_hours: p.opening_hours || '',
      description: p.description || '',
      latitude: p.latitude,
      longitude: p.longitude,
      category_ids: p.category_ids || [],
    });
    setPlaceModalOpen(true);
  };

  const handleSavePlace = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingPlaceId) {
        await apiFetch(`/api/admin/places/${editingPlaceId}`, {
          method: 'PUT',
          body: JSON.stringify(placeForm),
        });
        onNotify('Tempat seblak berhasil diperbarui.');
      } else {
        await apiFetch('/api/admin/places', {
          method: 'POST',
          body: JSON.stringify(placeForm),
        });
        onNotify('Tempat seblak baru berhasil ditambahkan.');
      }
      setPlaceModalOpen(false);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan tempat seblak.', true);
    }
  };

  const handleDeletePlace = async (placeId: number, name: string) => {
    try {
      await apiFetch(`/api/admin/places/${placeId}`, { method: 'DELETE' });
      onNotify(`"${name}" telah dihapus.`);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus tempat.', true);
    }
  };

  // Menu Handlers
  const openCreateMenu = () => {
    setEditingMenuId(null);
    setMenuForm({
      place_id: places[0]?.place_id || 1,
      menu_name: '',
      price: 15000,
      spicy_level: 'Pedas',
      description: '',
    });
    setMenuModalOpen(true);
  };

  const openEditMenu = (m: SeblakMenu) => {
    setEditingMenuId(m.menu_id);
    setMenuForm({
      place_id: m.place_id,
      menu_name: m.menu_name,
      price: m.price,
      spicy_level: m.spicy_level || 'Sedang',
      description: m.description || '',
    });
    setMenuModalOpen(true);
  };

  const handleSaveMenu = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingMenuId) {
        await apiFetch(`/api/admin/menus/${editingMenuId}`, {
          method: 'PUT',
          body: JSON.stringify(menuForm),
        });
        onNotify('Menu seblak diperbarui.');
      } else {
        await apiFetch('/api/admin/menus', {
          method: 'POST',
          body: JSON.stringify(menuForm),
        });
        onNotify('Menu baru ditambahkan.');
      }
      setMenuModalOpen(false);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan menu.', true);
    }
  };

  const handleDeleteMenu = async (menuId: number) => {
    try {
      await apiFetch(`/api/admin/menus/${menuId}`, { method: 'DELETE' });
      onNotify('Menu berhasil dihapus.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus menu.', true);
    }
  };

  // Topping Handlers
  const openCreateTopping = () => {
    setEditingToppingId(null);
    setToppingForm({
      place_id: selectedToppingPlaceId || prasmananPlaces[0]?.place_id || 0,
      topping_name: '',
      price: 3000,
    });
    setToppingModalOpen(true);
  };

  const openEditTopping = (topping: SeblakTopping) => {
    setEditingToppingId(topping.topping_id);
    setToppingForm({
      place_id: topping.place_id,
      topping_name: topping.topping_name,
      price: topping.price,
    });
    setToppingModalOpen(true);
  };

  const handleSaveTopping = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingToppingId) {
        await apiFetch(`/api/admin/toppings/${editingToppingId}`, {
          method: 'PUT',
          body: JSON.stringify(toppingForm),
        });
        onNotify('Topping berhasil diperbarui.');
      } else {
        await apiFetch('/api/admin/toppings', {
          method: 'POST',
          body: JSON.stringify(toppingForm),
        });
        onNotify('Topping berhasil ditambahkan.');
      }
      setToppingModalOpen(false);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan topping.', true);
    }
  };

  const handleDeleteTopping = async (toppingId: number) => {
    try {
      await apiFetch(`/api/admin/toppings/${toppingId}`, { method: 'DELETE' });
      onNotify('Topping berhasil dihapus.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus topping.', true);
    }
  };

  // Category & Relation Handlers
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingCatId) {
        await apiFetch(`/api/admin/categories/${editingCatId}`, {
          method: 'PUT',
          body: JSON.stringify({ category_name: catName }),
        });
        onNotify('Kategori diperbarui.');
      } else {
        await apiFetch('/api/admin/categories', {
          method: 'POST',
          body: JSON.stringify({ category_name: catName }),
        });
        onNotify('Kategori baru ditambahkan.');
      }
      setCatModalOpen(false);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan kategori.', true);
    }
  };

  const handleDeleteCategory = async (id: number) => {
    try {
      await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
      onNotify('Kategori berhasil dihapus.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus kategori.', true);
    }
  };

  const handleAddRelation = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/place-categories', {
        method: 'POST',
        body: JSON.stringify({ place_id: relPlaceId, category_id: relCatId }),
      });
      onNotify('Relasi kategori tempat ditambahkan.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menambah relasi.', true);
    }
  };

  const handleDeleteRelation = async (id: number) => {
    try {
      await apiFetch(`/api/admin/place-categories/${id}`, { method: 'DELETE' });
      onNotify('Relasi kategori dihapus.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus relasi.', true);
    }
  };

  // Review Handlers
  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingReviewId) return;
    try {
      await apiFetch(`/api/admin/reviews/${editingReviewId}`, {
        method: 'PUT',
        body: JSON.stringify(reviewForm),
      });
      onNotify('Ulasan diperbarui.');
      setReviewModalOpen(false);
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal memperbarui ulasan.', true);
    }
  };

  const handleDeleteReview = async (id: number) => {
    try {
      await apiFetch(`/api/admin/reviews/${id}`, { method: 'DELETE' });
      onNotify('Ulasan dihapus.');
      await loadAllAdminData();
      onDataChanged();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus ulasan.', true);
    }
  };

  // User Handlers
  const openCreateUser = () => {
    setEditingUserId(null);
    setUserForm({ full_name: '', phone_number: '', email: '', role: 'user', password: '' });
    setUserModalOpen(true);
  };

  const openEditUser = (u: User) => {
    setEditingUserId(u.user_id);
    setUserForm({
      full_name: u.full_name,
      phone_number: u.phone_number,
      email: u.email || '',
      role: u.role,
      password: '',
    });
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingUserId) {
        await apiFetch(`/api/admin/users/${editingUserId}`, {
          method: 'PUT',
          body: JSON.stringify(userForm),
        });
        onNotify('Data pengguna diperbarui.');
      } else {
        await apiFetch('/api/admin/users', {
          method: 'POST',
          body: JSON.stringify(userForm),
        });
        onNotify('Pengguna baru ditambahkan.');
      }
      setUserModalOpen(false);
      await loadAllAdminData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menyimpan pengguna.', true);
    }
  };

  const handleDeleteUser = async (userId: number) => {
    try {
      await apiFetch(`/api/admin/users/${userId}`, { method: 'DELETE' });
      onNotify('Pengguna berhasil dihapus.');
      await loadAllAdminData();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Gagal menghapus pengguna.', true);
    }
  };

  const filteredMenus =
    menuFilterPlaceId === 'all' ? menus : menus.filter((m) => m.place_id === menuFilterPlaceId);
  const prasmananCategoryId = categories.find(
    (category) => category.category_name.toLowerCase() === 'seblak prasmanan'
  )?.category_id;
  const prasmananPlaces = prasmananCategoryId
    ? places.filter((place) => place.category_ids?.includes(prasmananCategoryId))
    : [];
  const filteredToppings = toppings.filter(
    (topping) => topping.place_id === selectedToppingPlaceId
  );

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'places', label: 'Tempat Seblak', icon: <Store className="w-4 h-4" /> },
    { id: 'menus', label: 'Menu Seblak', icon: <Utensils className="w-4 h-4" /> },
    { id: 'toppings', label: 'Topping Prasmanan', icon: <Utensils className="w-4 h-4" /> },
    { id: 'categories', label: 'Kategori & Relasi', icon: <Layers className="w-4 h-4" /> },
    { id: 'reviews', label: 'Ulasan', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'users', label: 'Pengguna', icon: <Users className="w-4 h-4" /> },
  ];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-6">
      <div className="space-y-6">
        <div className="min-w-0 space-y-6">
          {/* Header & KPI Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1F2937]">Dashboard Admin SELBOC</h1>
              <p className="text-sm text-[#4B5563]">
                Kelola data geospasial UMKM seblak Pangkalpinang, menu, kategori, ulasan, dan pengguna.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { id: 'places' as const, label: 'Usaha Seblak', value: stats?.places ?? 0 },
              { id: 'menus' as const, label: 'Daftar Menu', value: stats?.menus ?? 0 },
              { id: 'categories' as const, label: 'Kategori', value: stats?.categories ?? 0 },
              { id: 'reviews' as const, label: 'Total Ulasan', value: stats?.reviews ?? 0 },
              { id: 'users' as const, label: 'Pengguna', value: stats?.users ?? 0 },
            ].map((kpi) => (
              <button
                key={kpi.id}
                type="button"
                onClick={() => setActiveTab(kpi.id)}
                aria-label={`Buka pengelolaan ${kpi.label}`}
                className="w-full rounded-xl border border-[#FDE68A] bg-white p-4 text-left transition-colors hover:border-[#F97316] hover:bg-[#FFFBEB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] focus-visible:ring-offset-2"
              >
                <div className="text-xs font-medium text-[#6B7280]">{kpi.label}</div>
                <div className="mt-1 font-mono-num text-2xl font-bold text-[#1F2937]">{kpi.value}</div>
              </button>
            ))}
          </div>

          <nav className="bg-white rounded-2xl border border-[#FDE68A] p-3">
            <h2 className="px-2 pb-2 text-xs font-bold uppercase tracking-wide text-[#9A3412]">
              Menu Admin
            </h2>
            <div className="flex gap-1 overflow-x-auto pb-1 selboc-scroll">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`inline-flex shrink-0 items-center gap-2 px-3 py-2.5 text-left text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    activeTab === tab.id
                      ? 'bg-[#FFF7ED] text-[#EA580C]'
                      : 'text-[#4B5563] hover:bg-[#FFFBEB] hover:text-[#1F2937]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              ))}
            </div>
          </nav>

          {loading ? (
            <div className="h-64 rounded-2xl bg-[#FEF3C7] animate-pulse" />
          ) : (
            <div className="bg-white rounded-2xl border border-[#FDE68A] overflow-hidden">
          {/* TAB 1: PLACES */}
          {activeTab === 'places' && (
            <div>
              <div className="p-4 border-b border-[#FEF3C7] flex items-center justify-between gap-4">
                <h2 className="font-display font-bold text-base text-[#1F2937]">
                  Data Usaha Seblak ({places.length})
                </h2>
                <button
                  type="button"
                  onClick={openCreatePlace}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Tempat</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FFF7ED] text-xs font-semibold text-[#4B5563] border-b border-[#FED7AA]">
                    <tr>
                      <th className="px-4 py-3">Nama Usaha</th>
                      <th className="px-4 py-3">Alamat</th>
                      <th className="px-4 py-3">Jam Buka</th>
                      <th className="px-4 py-3">Koordinat SRID 4326</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEF3C7]">
                    {places.map((p) => (
                      <tr key={p.place_id} className="hover:bg-[#FFFBEB]">
                        <td className="px-4 py-3 font-semibold text-[#1F2937]">
                          <div>{p.place_name}</div>
                          <div className="text-xs font-mono-num font-normal text-[#6B7280]">
                            {p.phone_number || '-'}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563] max-w-xs">{p.address}</td>
                        <td className="px-4 py-3 text-xs text-[#4B5563] whitespace-nowrap">
                          {p.opening_hours || '-'}
                        </td>
                        <td className="px-4 py-3 text-xs font-mono-num text-[#6B7280] whitespace-nowrap">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#F97316]" />
                            {Number(p.latitude).toFixed(4)}, {Number(p.longitude).toFixed(4)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditPlace(p)}
                              className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                              title="Edit"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlace(p.place_id, p.place_name)}
                              className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                              title="Hapus"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 2: MENUS */}
          {activeTab === 'menus' && (
            <div>
              <div className="p-4 border-b border-[#FEF3C7] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-display font-bold text-base text-[#1F2937]">
                    Daftar Menu ({filteredMenus.length})
                  </h2>
                  <select
                    value={menuFilterPlaceId}
                    onChange={(e) =>
                      setMenuFilterPlaceId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                    }
                    className="text-xs rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5"
                  >
                    <option value="all">Semua Tempat</option>
                    {places.map((p) => (
                      <option key={p.place_id} value={p.place_id}>
                        {p.place_name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={openCreateMenu}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Menu</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FFF7ED] text-xs font-semibold text-[#4B5563] border-b border-[#FED7AA]">
                    <tr>
                      <th className="px-4 py-3">Menu</th>
                      <th className="px-4 py-3">Tempat Usaha</th>
                      <th className="px-4 py-3">Level Pedas</th>
                      <th className="px-4 py-3 text-right">Harga</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEF3C7]">
                    {filteredMenus.map((m) => (
                      <tr key={m.menu_id} className="hover:bg-[#FFFBEB]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#1F2937]">{m.menu_name}</div>
                          {m.description && <div className="text-xs text-[#6B7280]">{m.description}</div>}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563]">{m.place_name}</td>
                        <td className="px-4 py-3 text-xs font-medium text-[#DC2626]">
                          {m.spicy_level || '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#1F2937]">
                          {formatRupiah(m.price)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditMenu(m)}
                              className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteMenu(m.menu_id)}
                              className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'toppings' && (
            <div>
              <div className="p-4 border-b border-[#FEF3C7] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <h2 className="font-display font-bold text-base text-[#1F2937]">
                    Pilihan Topping ({filteredToppings.length})
                  </h2>
                  <select
                    value={selectedToppingPlaceId}
                    onChange={(e) => setSelectedToppingPlaceId(Number(e.target.value))}
                    className="text-xs rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5"
                    disabled={prasmananPlaces.length === 0}
                  >
                    {prasmananPlaces.map((place) => (
                      <option key={place.place_id} value={place.place_id}>
                        {place.place_name}
                      </option>
                    ))}
                  </select>
                </div>
                <button
                  type="button"
                  onClick={openCreateTopping}
                  disabled={prasmananPlaces.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-50 rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Topping</span>
                </button>
              </div>
              {prasmananPlaces.length === 0 ? (
                <p className="p-5 text-sm text-[#6B7280]">
                  Belum ada tempat dengan kategori Seblak Prasmanan.
                </p>
              ) : filteredToppings.length === 0 ? (
                <p className="p-5 text-sm text-[#6B7280]">
                  Belum ada topping untuk tempat ini. Tambahkan topping agar pelanggan dapat melihat pilihannya.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FFF7ED] text-xs font-semibold text-[#4B5563] border-b border-[#FED7AA]">
                      <tr>
                        <th className="px-4 py-3">Nama Topping</th>
                        <th className="px-4 py-3 text-right">Harga</th>
                        <th className="px-4 py-3 text-right">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#FEF3C7]">
                      {filteredToppings.map((topping) => (
                        <tr key={topping.topping_id} className="hover:bg-[#FFFBEB]">
                          <td className="px-4 py-3 font-semibold text-[#1F2937]">
                            {topping.topping_name}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-num font-semibold text-[#1F2937]">
                            {formatRupiah(topping.price)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openEditTopping(topping)}
                                className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                                aria-label={`Edit topping ${topping.topping_name}`}
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTopping(topping.topping_id)}
                                className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                                aria-label={`Hapus topping ${topping.topping_name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: CATEGORIES & RELATIONS */}
          {activeTab === 'categories' && (
            <div className="p-5 grid lg:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display font-bold text-base text-[#1F2937]">
                    Master Kategori ({categories.length})
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingCatId(null);
                      setCatName('');
                      setCatModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tambah Kategori</span>
                  </button>
                </div>

                <div className="border border-[#FDE68A] rounded-xl divide-y divide-[#FEF3C7]">
                  {categories.map((c) => (
                    <div key={c.category_id} className="px-4 py-3 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-sm text-[#1F2937]">{c.category_name}</div>
                        <div className="text-xs font-mono-num text-[#6B7280]">
                          {c.place_count ?? 0} tempat terkait
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingCatId(c.category_id);
                            setCatName(c.category_name);
                            setCatModalOpen(true);
                          }}
                          className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(c.category_id)}
                          className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <h2 className="font-display font-bold text-base text-[#1F2937]">
                  Relasi Kategori Tempat (`place_categories`)
                </h2>
                <form onSubmit={handleAddRelation} className="flex flex-wrap gap-2">
                  <select
                    value={relPlaceId}
                    onChange={(e) => setRelPlaceId(Number(e.target.value))}
                    className="flex-1 min-w-[160px] text-xs rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2"
                  >
                    {places.map((p) => (
                      <option key={p.place_id} value={p.place_id}>
                        {p.place_name}
                      </option>
                    ))}
                  </select>
                  <select
                    value={relCatId}
                    onChange={(e) => setRelCatId(Number(e.target.value))}
                    className="text-xs rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2"
                  >
                    {categories.map((c) => (
                      <option key={c.category_id} value={c.category_id}>
                        {c.category_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    className="px-3.5 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                  >
                    Pasangkan
                  </button>
                </form>

                <div className="max-h-80 overflow-y-auto border border-[#FDE68A] rounded-xl divide-y divide-[#FEF3C7]">
                  {placeCategories.map((rel) => (
                    <div key={rel.id} className="px-4 py-2.5 flex items-center justify-between text-xs">
                      <div>
                        <span className="font-semibold text-[#1F2937]">{rel.place_name}</span>
                        <span className="mx-1.5 text-[#9CA3AF]">·</span>
                        <span className="font-medium text-[#EA580C]">{rel.category_name}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteRelation(rel.id)}
                        className="p-1.5 text-[#DC2626] hover:bg-[#FEF2F2] rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: REVIEWS */}
          {activeTab === 'reviews' && (
            <div>
              <div className="p-4 border-b border-[#FEF3C7]">
                <h2 className="font-display font-bold text-base text-[#1F2937]">
                  Moderasi Ulasan & Rating ({reviews.length})
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FFF7ED] text-xs font-semibold text-[#4B5563] border-b border-[#FED7AA]">
                    <tr>
                      <th className="px-4 py-3">Pengulas</th>
                      <th className="px-4 py-3">Tempat Seblak</th>
                      <th className="px-4 py-3">Rating</th>
                      <th className="px-4 py-3">Komentar</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEF3C7]">
                    {reviews.map((r) => (
                      <tr key={r.review_id} className="hover:bg-[#FFFBEB]">
                        <td className="px-4 py-3 text-xs">
                          <div className="font-semibold text-[#1F2937]">{r.full_name}</div>
                          <div className="font-mono-num text-[#6B7280]">{r.phone_number}</div>
                        </td>
                        <td className="px-4 py-3 text-xs font-medium text-[#1F2937]">{r.place_name}</td>
                        <td className="px-4 py-3 font-mono-num text-xs font-bold text-[#F97316]">
                          <span className="inline-flex items-center gap-1">
                            <Star className="w-3.5 h-3.5 fill-[#F97316]" />
                            {r.rating}/5
                          </span>
                        </td>
                        <td className="px-4 py-3 text-xs text-[#4B5563] max-w-md">{r.review || '-'}</td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReviewId(r.review_id);
                                setReviewForm({ rating: r.rating, review: r.review || '' });
                                setReviewModalOpen(true);
                              }}
                              className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteReview(r.review_id)}
                              className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 5: USERS */}
          {activeTab === 'users' && (
            <div>
              <div className="p-4 border-b border-[#FEF3C7] flex items-center justify-between">
                <h2 className="font-display font-bold text-base text-[#1F2937]">
                  Manajemen Pengguna ({users.length})
                </h2>
                <button
                  type="button"
                  onClick={openCreateUser}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tambah Pengguna</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-[#FFF7ED] text-xs font-semibold text-[#4B5563] border-b border-[#FED7AA]">
                    <tr>
                      <th className="px-4 py-3">Nama Lengkap</th>
                      <th className="px-4 py-3">Nomor HP</th>
                      <th className="px-4 py-3">Email (Opsional)</th>
                      <th className="px-4 py-3">Peran</th>
                      <th className="px-4 py-3 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#FEF3C7]">
                    {users.map((u) => (
                      <tr key={u.user_id} className="hover:bg-[#FFFBEB]">
                        <td className="px-4 py-3 font-semibold text-[#1F2937]">{u.full_name}</td>
                        <td className="px-4 py-3 font-mono-num text-xs text-[#1F2937]">
                          {u.phone_number}
                        </td>
                        <td className="px-4 py-3 text-xs text-[#6B7280]">
                          {u.email || <span className="italic">Tidak diisi</span>}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">
                          <span className={u.role === 'admin' ? 'text-[#DC2626]' : 'text-[#EA580C]'}>
                            {u.role === 'admin' ? 'Admin' : 'User'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditUser(u)}
                              className="p-2 text-[#EA580C] hover:bg-[#FFF7ED] rounded-lg cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteUser(u.user_id)}
                              disabled={u.user_id === user.user_id}
                              className="p-2 text-[#DC2626] hover:bg-[#FEF2F2] disabled:opacity-40 rounded-lg cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
            </div>
          )}
        </div>
      </div>

      {/* PLACE FORM MODAL */}
      {placeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="sticky top-0 bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                {editingPlaceId ? 'Edit Tempat Seblak' : 'Tambah Tempat Seblak Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setPlaceModalOpen(false)}
                className="p-1.5 rounded-lg text-[#6B7280] hover:bg-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSavePlace} className="p-6 space-y-4 text-sm">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Nama Usaha *</label>
                  <input
                    required
                    value={placeForm.place_name}
                    onChange={(e) => setPlaceForm({ ...placeForm, place_name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Nomor HP / WhatsApp</label>
                  <input
                    value={placeForm.phone_number}
                    onChange={(e) => setPlaceForm({ ...placeForm, phone_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Alamat Lengkap *</label>
                <input
                  required
                  value={placeForm.address}
                  onChange={(e) => setPlaceForm({ ...placeForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Jam Operasional</label>
                  <input
                    value={placeForm.opening_hours}
                    onChange={(e) => setPlaceForm({ ...placeForm, opening_hours: e.target.value })}
                    placeholder="10:00 - 22:00 WIB"
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Kategori Usaha</label>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {categories.map((c) => {
                      const checked = placeForm.category_ids.includes(c.category_id);
                      return (
                        <label key={c.category_id} className="inline-flex items-center gap-1.5 text-xs cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) => {
                              const next = e.target.checked
                                ? [...placeForm.category_ids, c.category_id]
                                : placeForm.category_ids.filter((id) => id !== c.category_id);
                              setPlaceForm({ ...placeForm, category_ids: next });
                            }}
                            className="accent-[#F97316]"
                          />
                          <span>{c.category_name}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={placeForm.description}
                  onChange={(e) => setPlaceForm({ ...placeForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>

              <AdminCoordinatePicker
                latitude={placeForm.latitude}
                longitude={placeForm.longitude}
                onChange={(lat, lng) => setPlaceForm({ ...placeForm, latitude: lat, longitude: lng })}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">Latitude (SRID 4326)</label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={placeForm.latitude}
                    onChange={(e) => setPlaceForm({ ...placeForm, latitude: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Longitude (SRID 4326)</label>
                  <input
                    type="number"
                    step="0.000001"
                    required
                    value={placeForm.longitude}
                    onChange={(e) => setPlaceForm({ ...placeForm, longitude: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPlaceModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-[#4B5563] bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan Tempat
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MENU MODAL */}
      {menuModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                {editingMenuId ? 'Edit Menu' : 'Tambah Menu Seblak'}
              </h3>
              <button type="button" onClick={() => setMenuModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
            <form onSubmit={handleSaveMenu} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Tempat Seblak *</label>
                <select
                  value={menuForm.place_id}
                  onChange={(e) => setMenuForm({ ...menuForm, place_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                >
                  {places.map((p) => (
                    <option key={p.place_id} value={p.place_id}>
                      {p.place_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Menu *</label>
                <input
                  required
                  value={menuForm.menu_name}
                  onChange={(e) => setMenuForm({ ...menuForm, menu_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Harga (Rp) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={menuForm.price}
                    onChange={(e) => setMenuForm({ ...menuForm, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Level Pedas</label>
                  <select
                    value={menuForm.spicy_level}
                    onChange={(e) => setMenuForm({ ...menuForm, spicy_level: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  >
                    {SPICY_LEVEL_OPTIONS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Deskripsi</label>
                <textarea
                  rows={2}
                  value={menuForm.description}
                  onChange={(e) => setMenuForm({ ...menuForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setMenuModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan Menu
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TOPPING MODAL */}
      {toppingModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                {editingToppingId ? 'Edit Topping' : 'Tambah Topping Prasmanan'}
              </h3>
              <button
                type="button"
                onClick={() => setToppingModalOpen(false)}
                className="cursor-pointer"
                aria-label="Tutup form topping"
              >
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
            <form onSubmit={handleSaveTopping} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Tempat Seblak Prasmanan *</label>
                <select
                  required
                  value={toppingForm.place_id}
                  onChange={(e) => setToppingForm({ ...toppingForm, place_id: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                >
                  {prasmananPlaces.map((place) => (
                    <option key={place.place_id} value={place.place_id}>
                      {place.place_name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Topping *</label>
                <input
                  required
                  maxLength={100}
                  value={toppingForm.topping_name}
                  onChange={(e) => setToppingForm({ ...toppingForm, topping_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  placeholder="Contoh: Dumpling"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Harga (Rp) *</label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  required
                  value={toppingForm.price}
                  onChange={(e) => setToppingForm({ ...toppingForm, price: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setToppingModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan Topping
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {catModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                {editingCatId ? 'Edit Kategori' : 'Tambah Kategori'}
              </h3>
              <button type="button" onClick={() => setCatModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
            <form onSubmit={handleSaveCategory} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Kategori *</label>
                <input
                  required
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCatModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* REVIEW MODAL */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-sm bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">Edit Ulasan</h3>
              <button type="button" onClick={() => setReviewModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
            <form onSubmit={handleSaveReview} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Rating (1–5)</label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Bintang
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Isi Ulasan</label>
                <textarea
                  rows={3}
                  value={reviewForm.review}
                  onChange={(e) => setReviewForm({ ...reviewForm, review: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* USER MODAL */}
      {userModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45">
          <div className="w-full max-w-md bg-white rounded-2xl border border-[#FED7AA] shadow-xl">
            <div className="bg-[#FFF7ED] px-6 py-4 border-b border-[#FED7AA] flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#1F2937]">
                {editingUserId ? 'Edit Pengguna' : 'Tambah Pengguna Baru'}
              </h3>
              <button type="button" onClick={() => setUserModalOpen(false)} className="cursor-pointer">
                <X className="w-5 h-5 text-[#6B7280]" />
              </button>
            </div>
            <form onSubmit={handleSaveUser} className="p-6 space-y-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Nama Lengkap *</label>
                <input
                  required
                  value={userForm.full_name}
                  onChange={(e) => setUserForm({ ...userForm, full_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Nomor HP (Login Utama) *</label>
                <input
                  required
                  value={userForm.phone_number}
                  onChange={(e) => setUserForm({ ...userForm, phone_number: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB] font-mono-num"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Email (Opsional)</label>
                <input
                  type="email"
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Peran</label>
                  <select
                    value={userForm.role}
                    onChange={(e) =>
                      setUserForm({ ...userForm, role: e.target.value === 'admin' ? 'admin' : 'user' })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  >
                    <option value="user">User</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">
                    {editingUserId ? 'Password Baru (Opsional)' : 'Password *'}
                  </label>
                  <input
                    type="password"
                    required={!editingUserId}
                    minLength={editingUserId ? 0 : 6}
                    value={userForm.password}
                    onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                    placeholder={editingUserId ? 'Kosongkan jika tetap' : 'Min 6 karakter'}
                    className="w-full px-3 py-2 rounded-lg border border-[#FDE68A] bg-[#FFFBEB]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold bg-[#FEF3C7] rounded-lg cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                >
                  Simpan Pengguna
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
