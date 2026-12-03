import type { SeblakPlace, UserLocation } from '../types/index.ts';

export const PANGKALPINANG_LANDMARKS: UserLocation[] = [
  { lat: -2.1291, lng: 106.1138, label: 'Alun-Alun Taman Merdeka (Pusat Kota)' },
  { lat: -2.1264, lng: 106.1038, label: 'Koridor Jl. Pahlawan 12 (Gerunggang)' },
  { lat: -2.1225, lng: 106.1098, label: 'Taman Sari / Gedung Nasional' },
  { lat: -2.1385, lng: 106.1538, label: 'Kawasan Perkantoran Air Itam' },
  { lat: -2.1045, lng: 106.0742, label: 'Area Tua Tunu / Kampak' },
  { lat: -2.0928, lng: 106.1122, label: 'Selindung Baru / Gabek' },
];

export const SPICY_LEVEL_OPTIONS = [
  'Tidak Pedas',
  'Sedang',
  'Pedas',
  'Ekstra Pedas',
  'Super Pedas',
] as const;

export function formatRupiah(amount: number | null | undefined): string {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '-';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDistance(meters: number | null | undefined): string {
  if (meters === null || meters === undefined || Number.isNaN(meters)) return '-';
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(2).replace('.', ',')} km`;
}

export function getWhatsappUrl(phone: string | null | undefined, placeName: string): string | null {
  if (!phone) return null;
  const digits = phone.replace(/[^\d]/g, '');
  if (!digits) return null;
  const waNumber = digits.startsWith('0') ? `62${digits.slice(1)}` : digits;
  const text = encodeURIComponent(`Halo ${placeName}, saya melihat info dari SELBOC Pangkalpinang. Apakah seblak sedang buka?`);
  return `https://wa.me/${waNumber}?text=${text}`;
}

export function getSpicyTone(level: string | null | undefined): {
  label: string;
  colorClass: string;
  heatCount: number;
} {
  switch (level) {
    case 'Super Pedas':
      return { label: 'Super Pedas', colorClass: 'text-[#DC2626] font-semibold', heatCount: 5 };
    case 'Ekstra Pedas':
      return { label: 'Ekstra Pedas', colorClass: 'text-[#DC2626] font-medium', heatCount: 4 };
    case 'Pedas':
      return { label: 'Pedas', colorClass: 'text-[#EA580C] font-medium', heatCount: 3 };
    case 'Sedang':
      return { label: 'Sedang', colorClass: 'text-[#D97706]', heatCount: 2 };
    default:
      return { label: level || 'Tidak Pedas', colorClass: 'text-[#4B5563]', heatCount: 1 };
  }
}

export function getPlaceImageUrl(place: Pick<SeblakPlace, 'categories' | 'place_id'>): string {
  const catNames = place.categories.map((c) => c.category_name.toLowerCase());
  if (catNames.some((n) => n.includes('seafood'))) {
    return '/src/assets/images/seblak_seafood_pangkalpinang_1796222575882.jpg';
  }
  if (catNames.some((n) => n.includes('prasmanan'))) {
    return '/src/assets/images/seblak_prasmanan_topping_1796222574825.jpg';
  }
  return '/src/assets/images/seblak_kuah_pedas_1796222575598.jpg';
}
