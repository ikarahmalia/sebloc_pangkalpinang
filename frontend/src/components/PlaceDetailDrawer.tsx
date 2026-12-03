import { useEffect, useState } from 'react';
import {
  Clock,
  Flame,
  Heart,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Star,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import { apiFetch } from '../lib/api.ts';
import {
  formatDistance,
  formatRupiah,
  getPlaceImageUrl,
  getSpicyTone,
  getWhatsappUrl,
} from '../lib/format.ts';
import { useAuth } from '../context/AuthContext.tsx';
import type { PlaceReview, SeblakPlace, UserLocation } from '../types/index.ts';

interface PlaceDetailDrawerProps {
  placeId: number | null;
  userLocation: UserLocation;
  isNearest: boolean;
  onClose: () => void;
  onToggleFavorite: (place: SeblakPlace) => void;
  onOpenAuth: () => void;
  onReviewAdded: () => void;
}

export function PlaceDetailDrawer({
  placeId,
  userLocation,
  isNearest,
  onClose,
  onToggleFavorite,
  onOpenAuth,
  onReviewAdded,
}: PlaceDetailDrawerProps) {
  const { user } = useAuth();
  const [place, setPlace] = useState<SeblakPlace | null>(null);
  const [loading, setLoading] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState('');

  useEffect(() => {
    if (!placeId) {
      setPlace(null);
      return;
    }
    setImgFailed(false);
    setLoading(true);
    apiFetch<{ place: SeblakPlace }>(
      `/api/places/${placeId}?lat=${userLocation.lat}&lng=${userLocation.lng}`
    )
      .then((res) => setPlace(res.place))
      .catch(() => setPlace(null))
      .finally(() => setLoading(false));
  }, [placeId, userLocation.lat, userLocation.lng]);

  if (!placeId) return null;

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      onOpenAuth();
      return;
    }
    if (!place) return;

    setSubmitting(true);
    setReviewError('');
    try {
      const res = await apiFetch<{ review: PlaceReview }>(`/api/places/${place.place_id}/reviews`, {
        method: 'POST',
        body: JSON.stringify({ rating, review: reviewText }),
      });
      const updatedReviews = [res.review, ...(place.reviews || [])];
      const newAvg =
        updatedReviews.reduce((acc, r) => acc + r.rating, 0) / updatedReviews.length;
      setPlace({
        ...place,
        reviews: updatedReviews,
        review_count: updatedReviews.length,
        avg_rating: Number(newAvg.toFixed(1)),
      });
      setReviewText('');
      setRating(5);
      onReviewAdded();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Gagal mengirim ulasan.');
    } finally {
      setSubmitting(false);
    }
  };

  const waUrl = place ? getWhatsappUrl(place.phone_number, place.place_name) : null;
  const isPrasmanan = place?.categories.some(
    (category) => category.category_name.toLowerCase() === 'seblak prasmanan'
  );
  const placeToppings = place?.toppings ?? [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[1px]">
      <div className="w-full max-w-xl bg-[#FFFBEB] h-full overflow-y-auto shadow-2xl border-l border-[#FED7AA] flex flex-col">
        <div className="sticky top-0 z-20 bg-white border-b border-[#FED7AA] px-5 py-3.5 flex items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-[#1F2937] truncate">
            {place ? place.place_name : 'Memuat Detail Usaha...'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[#4B5563] hover:bg-[#FFF7ED] cursor-pointer"
            aria-label="Tutup detail"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !place ? (
          <div className="p-6 space-y-4">
            <div className="h-48 rounded-xl bg-[#FEF3C7] animate-pulse" />
            <div className="h-6 w-2/3 rounded bg-[#FEF3C7] animate-pulse" />
            <div className="h-24 rounded-xl bg-[#FEF3C7] animate-pulse" />
          </div>
        ) : (
          <div className="p-5 space-y-6">
            {/* Cover Header */}
            <div className="relative h-52 rounded-xl overflow-hidden bg-gradient-to-br from-[#F97316] to-[#DC2626] border border-[#FED7AA]">
              {!imgFailed ? (
                <img
                  src={getPlaceImageUrl(place)}
                  alt={place.place_name}
                  referrerPolicy="no-referrer"
                  onError={() => setImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-white gap-2">
                  <UtensilsCrossed className="w-10 h-10 opacity-90" />
                  <span className="font-display font-semibold text-sm">{place.place_name}</span>
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 text-white flex items-end justify-between gap-3">
                <div>
                  {isNearest && (
                    <span className="inline-block mb-1.5 px-2 py-0.5 text-[11px] font-semibold bg-[#DC2626] text-white rounded">
                      Terdekat Dari Anda
                    </span>
                  )}
                  <h3 className="font-display text-xl font-bold leading-tight">{place.place_name}</h3>
                  <div className="mt-1 text-xs text-white/90 flex items-center gap-2">
                    <span className="inline-flex items-center gap-1 font-mono-num">
                      <Star className="w-3.5 h-3.5 text-[#FBBF24] fill-[#FBBF24]" />
                      {place.avg_rating > 0 ? place.avg_rating.toFixed(1) : 'Belum ada rating'} ({place.review_count} ulasan)
                    </span>
                    {place.distance_meters !== null && (
                      <>
                        <span>·</span>
                        <span className="font-mono-num font-semibold">
                          {formatDistance(place.distance_meters)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onToggleFavorite(place);
                    setPlace({ ...place, is_favorite: !place.is_favorite });
                  }}
                  className={`p-2.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                    place.is_favorite
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-white/90 text-[#1F2937] hover:bg-white'
                  }`}
                  aria-label="Favorit"
                >
                  <Heart className={`w-4 h-4 ${place.is_favorite ? 'fill-white' : ''}`} />
                </button>
              </div>
            </div>

            {/* Info Grid */}
            <div className="bg-white rounded-xl border border-[#FDE68A] p-4 space-y-3 text-sm">
              <div className="flex items-start gap-2.5 text-[#1F2937]">
                <MapPin className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                <div>
                  <div className="font-medium">{place.address}</div>
                  <div className="text-xs font-mono-num text-[#6B7280] mt-0.5">
                    Koordinat SRID 4326: {place.latitude.toFixed(5)}, {place.longitude.toFixed(5)}
                  </div>
                </div>
              </div>

              {place.opening_hours && (
                <div className="flex items-center gap-2.5 text-[#4B5563]">
                  <Clock className="w-4 h-4 text-[#F97316] shrink-0" />
                  <span>{place.opening_hours}</span>
                </div>
              )}

              <div className="text-xs text-[#6B7280] pt-1">
                Kategori:{' '}
                <span className="font-semibold text-[#EA580C]">
                  {place.categories.map((c) => c.category_name).join(' · ') || '-'}
                </span>
              </div>

              {place.description && (
                <p className="text-sm text-[#4B5563] leading-relaxed pt-2 border-t border-[#FEF3C7]">
                  {place.description}
                </p>
              )}

              <div className="pt-2 flex flex-wrap gap-2">
                {place.phone_number && (
                  <a
                    href={`tel:${place.phone_number}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#FFF7ED] text-[#EA580C] border border-[#FED7AA] hover:bg-[#FFEDD5]"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span className="font-mono-num">{place.phone_number}</span>
                  </a>
                )}
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#F97316] text-white hover:bg-[#EA580C]"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>Chat WhatsApp</span>
                  </a>
                )}
                <a
                  href={`https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=${userLocation.lat}%2C${userLocation.lng}%3B${place.latitude}%2C${place.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-[#1F2937] border border-[#FDE68A] hover:bg-[#FFFBEB]"
                >
                  <Navigation className="w-3.5 h-3.5 text-[#DC2626]" />
                  <span>Rute OpenStreetMap</span>
                </a>
              </div>
            </div>

            {isPrasmanan && (
              <section className="space-y-3">
                <div>
                  <h4 className="font-display text-base font-bold text-[#1F2937]">
                    Pilihan Topping
                  </h4>
                  <p className="text-xs text-[#6B7280] mt-1">
                    Pilih langsung topping yang diinginkan di tempat.
                  </p>
                </div>
                {placeToppings.length === 0 ? (
                  <div className="bg-white rounded-xl border border-[#FDE68A] p-4 text-sm text-[#6B7280]">
                    Belum ada daftar topping untuk tempat ini.
                  </div>
                ) : (
                  <div className="bg-white rounded-xl border border-[#FDE68A] divide-y divide-[#FEF3C7]">
                    {placeToppings.map((topping) => (
                      <div
                        key={topping.topping_id}
                        className="p-3.5 flex items-center justify-between gap-4"
                      >
                        <span className="font-semibold text-sm text-[#1F2937]">
                          {topping.topping_name}
                        </span>
                        <span className="font-mono-num text-sm font-bold text-[#EA580C] whitespace-nowrap">
                          {formatRupiah(topping.price)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {/* Menu List */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-base font-bold text-[#1F2937]">
                  Daftar Menu & Harga ({place.menus.length})
                </h4>
              </div>

              {place.menus.length === 0 ? (
                <div className="bg-white rounded-xl border border-[#FDE68A] p-4 text-sm text-[#6B7280]">
                  Belum ada data menu untuk tempat ini.
                </div>
              ) : (
                <div className="bg-white rounded-xl border border-[#FDE68A] divide-y divide-[#FEF3C7]">
                  {place.menus.map((menu) => {
                    const spicy = getSpicyTone(menu.spicy_level);
                    return (
                      <div key={menu.menu_id} className="p-3.5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="font-semibold text-sm text-[#1F2937]">{menu.menu_name}</div>
                          {menu.description && (
                            <p className="text-xs text-[#6B7280] leading-relaxed">{menu.description}</p>
                          )}
                          {menu.spicy_level && (
                            <div className={`inline-flex items-center gap-1 text-xs ${spicy.colorClass}`}>
                              <Flame className="w-3.5 h-3.5" />
                              <span>{spicy.label}</span>
                            </div>
                          )}
                        </div>
                        <div className="font-mono-num text-sm font-bold text-[#EA580C] whitespace-nowrap">
                          {formatRupiah(menu.price)}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Reviews Section */}
            <section className="space-y-3 pb-6">
              <h4 className="font-display text-base font-bold text-[#1F2937]">
                Ulasan Pengunjung ({place.reviews?.length || 0})
              </h4>

              <form
                onSubmit={handleSubmitReview}
                className="bg-white rounded-xl border border-[#FDE68A] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#1F2937]">
                    {user ? `Beri Rating sebagai ${user.full_name}` : 'Masuk untuk memberi ulasan'}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        className="p-1 cursor-pointer"
                        aria-label={`Beri ${star} bintang`}
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= rating
                              ? 'text-[#F97316] fill-[#F97316]'
                              : 'text-[#D1D5DB]'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Bagikan pengalaman rasa kuah, topping, atau suasana tempat..."
                  className="w-full rounded-lg border border-[#FDE68A] bg-[#FFFBEB] px-3 py-2 text-sm focus:outline-none focus:border-[#F97316]"
                />

                {reviewError && <p className="text-xs text-[#DC2626]">{reviewError}</p>}

                <div className="flex justify-end">
                  {user ? (
                    <button
                      type="submit"
                      disabled={submitting}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-60 rounded-lg cursor-pointer"
                    >
                      {submitting ? 'Mengirim...' : 'Kirim Ulasan'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="px-4 py-2 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-lg cursor-pointer"
                    >
                      Masuk dengan Nomor HP
                    </button>
                  )}
                </div>
              </form>

              <div className="space-y-2.5">
                {(place.reviews || []).length === 0 ? (
                  <p className="text-xs text-[#6B7280] bg-white rounded-xl border border-[#FDE68A] p-4">
                    Belum ada ulasan untuk tempat seblak ini. Jadilah yang pertama mengulas!
                  </p>
                ) : (
                  place.reviews!.map((rev) => (
                    <div
                      key={rev.review_id}
                      className="bg-white rounded-xl border border-[#FDE68A] p-3.5 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs text-[#1F2937]">{rev.full_name}</span>
                        <span className="inline-flex items-center gap-1 font-mono-num text-xs font-semibold text-[#F97316]">
                          <Star className="w-3.5 h-3.5 fill-[#F97316]" />
                          {rev.rating}/5
                        </span>
                      </div>
                      {rev.review && <p className="text-xs text-[#4B5563] leading-relaxed">{rev.review}</p>}
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}
