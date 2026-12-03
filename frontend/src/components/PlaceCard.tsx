import { Flame, Heart, MapPin, Star } from 'lucide-react';
import { formatDistance, formatRupiah, getSpicyTone } from '../lib/format.ts';
import type { SeblakPlace } from '../types/index.ts';

interface PlaceCardProps {
  place: SeblakPlace;
  isNearest: boolean;
  isSelected: boolean;
  onSelect: (place: SeblakPlace) => void;
  onToggleFavorite: (place: SeblakPlace) => void;
}

export function PlaceCard({
  place,
  isNearest,
  isSelected,
  onSelect,
  onToggleFavorite,
}: PlaceCardProps) {
  const topSpicy = place.menus.reduce<string | null>((acc, m) => {
    const order = ['Tidak Pedas', 'Sedang', 'Pedas', 'Ekstra Pedas', 'Super Pedas'];
    if (!m.spicy_level) return acc;
    if (!acc) return m.spicy_level;
    return order.indexOf(m.spicy_level) > order.indexOf(acc) ? m.spicy_level : acc;
  }, null);

  const spicyInfo = getSpicyTone(topSpicy);
  const categoryText = place.categories.map((c) => c.category_name).join(', ') || 'Seblak Umum';

  return (
    <article
      className={`rounded-xl p-4 transition-colors border ${
        isSelected
          ? 'bg-[#FFF7ED] border-[#F97316]'
          : 'bg-white border-[#FDE68A] hover:border-[#F97316]'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <button
          type="button"
          onClick={() => onSelect(place)}
          className="text-left flex-1 min-w-0 cursor-pointer focus-visible:outline-none"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="font-display text-[15px] font-bold text-[#1F2937] leading-snug">
              {place.place_name}
            </h3>
            {isNearest && (
              <span className="inline-flex items-center px-2 py-0.5 text-[11px] font-semibold bg-[#DC2626] text-white rounded-md whitespace-nowrap">
                Terdekat
              </span>
            )}
          </div>

          <div className="mt-1 flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-[#6B7280]">
            <span className="truncate max-w-[200px] text-[#EA580C] font-medium">{categoryText}</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono-num text-[#1F2937]">
              <Star className="w-3.5 h-3.5 text-[#F97316] fill-[#F97316]" />
              {place.avg_rating > 0 ? place.avg_rating.toFixed(1) : 'Baru'}
              {place.review_count > 0 && (
                <span className="text-[#6B7280]">({place.review_count})</span>
              )}
            </span>
            {place.opening_hours && (
              <>
                <span aria-hidden="true">·</span>
                <span>{place.opening_hours}</span>
              </>
            )}
          </div>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleFavorite(place);
          }}
          aria-label={place.is_favorite ? 'Hapus dari favorit' : 'Simpan ke favorit'}
          className={`p-2 rounded-lg transition-colors shrink-0 cursor-pointer ${
            place.is_favorite
              ? 'text-[#DC2626] bg-[#FEF2F2]'
              : 'text-[#9CA3AF] hover:text-[#DC2626] hover:bg-[#FFF7ED]'
          }`}
        >
          <Heart className={`w-4 h-4 ${place.is_favorite ? 'fill-[#DC2626]' : ''}`} />
        </button>
      </div>

      <button
        type="button"
        onClick={() => onSelect(place)}
        className="mt-2.5 w-full text-left cursor-pointer space-y-2"
      >
        <p className="text-xs text-[#4B5563] line-clamp-2 flex items-start gap-1.5">
          <MapPin className="w-3.5 h-3.5 text-[#F97316] shrink-0 mt-0.5" />
          <span>{place.address}</span>
        </p>

        <div className="pt-2 border-t border-[#FEF3C7] flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            {place.min_price !== null && (
              <span className="font-mono-num font-semibold text-[#1F2937]">
                Mulai {formatRupiah(place.min_price)}
              </span>
            )}
            {topSpicy && (
              <span className={`inline-flex items-center gap-1 ${spicyInfo.colorClass}`}>
                <Flame className="w-3.5 h-3.5" />
                <span>{spicyInfo.label}</span>
              </span>
            )}
          </div>

          {place.distance_meters !== null && (
            <span className="font-mono-num font-semibold text-[#DC2626] whitespace-nowrap">
              {formatDistance(place.distance_meters)}
            </span>
          )}
        </div>
      </button>
    </article>
  );
}
