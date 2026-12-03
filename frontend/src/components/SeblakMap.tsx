import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, MousePointerClick } from 'lucide-react';
import { formatDistance, formatRupiah } from '../lib/format.ts';
import type { SeblakPlace, UserLocation } from '../types/index.ts';

interface SeblakMapProps {
  places: SeblakPlace[];
  userLocation: UserLocation;
  selectedPlaceId: number | null;
  nearestPlaceId: number | null;
  radiusKm: number | null;
  onSelectPlace: (place: SeblakPlace) => void;
  onChangeUserLocation: (coords: { lat: number; lng: number; label: string }) => void;
}

function createSeblakIcon(isNearest: boolean, isSelected: boolean): L.DivIcon {
  const fill = isNearest || isSelected ? '#DC2626' : '#F97316';
  const ring = isSelected ? '#1F2937' : '#FFFFFF';
  const size = isSelected || isNearest ? 36 : 30;

  return L.divIcon({
    className: 'selboc-custom-marker',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size + 4],
    html: `
      <svg width="${size}" height="${size}" viewBox="0 0 36 36" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M18 2C10.82 2 5 7.82 5 15C5 24.75 18 34 18 34C18 34 31 24.75 31 15C31 7.82 25.18 2 18 2Z" fill="${fill}" stroke="${ring}" stroke-width="2.5"/>
        <circle cx="18" cy="14" r="5" fill="#FFFBEB"/>
      </svg>
    `,
  });
}

function createUserIcon(): L.DivIcon {
  return L.divIcon({
    className: 'selboc-custom-marker',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -16],
    html: `
      <div style="width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
        <div style="width:20px;height:20px;border-radius:9999px;background:#1D4ED8;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></div>
      </div>
    `,
  });
}

export function SeblakMap({
  places,
  userLocation,
  selectedPlaceId,
  nearestPlaceId,
  radiusKm,
  onSelectPlace,
  onChangeUserLocation,
}: SeblakMapProps) {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const userMarkerRef = useRef<L.Marker | null>(null);
  const radiusCircleRef = useRef<L.Circle | null>(null);
  const routeLineRef = useRef<L.Polyline | null>(null);
  const [pickOnClick, setPickOnClick] = useState(true);

  const pickOnClickRef = useRef(pickOnClick);
  pickOnClickRef.current = pickOnClick;

  const onChangeUserLocationRef = useRef(onChangeUserLocation);
  onChangeUserLocationRef.current = onChangeUserLocation;

  const onSelectPlaceRef = useRef(onSelectPlace);
  onSelectPlaceRef.current = onSelectPlace;

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [userLocation.lat, userLocation.lng],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layerGroup = L.layerGroup().addTo(map);
    markersLayerRef.current = layerGroup;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (!pickOnClickRef.current) return;
      onChangeUserLocationRef.current({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
        label: 'Titik Peta Pilihan Anda',
      });
    });

    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Update User Pin & Radius Circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng([userLocation.lat, userLocation.lng]);
    } else {
      const marker = L.marker([userLocation.lat, userLocation.lng], {
        icon: createUserIcon(),
        draggable: true,
        zIndexOffset: 900,
      }).addTo(map);

      marker.bindTooltip('Lokasi Anda (geser untuk ubah)', {
        direction: 'top',
        offset: [0, -10],
      });

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        onChangeUserLocationRef.current({
          lat: Number(pos.lat.toFixed(6)),
          lng: Number(pos.lng.toFixed(6)),
          label: 'Pin Lokasi Digeser',
        });
      });

      userMarkerRef.current = marker;
    }

    if (radiusCircleRef.current) {
      radiusCircleRef.current.remove();
      radiusCircleRef.current = null;
    }

    if (radiusKm && radiusKm > 0) {
      radiusCircleRef.current = L.circle([userLocation.lat, userLocation.lng], {
        radius: radiusKm * 1000,
        color: '#F97316',
        weight: 1.5,
        dashArray: '6 4',
        fillColor: '#FDBA74',
        fillOpacity: 0.14,
      }).addTo(map);
    }
  }, [userLocation, radiusKm]);

  // Update Seblak Place Markers & Connecting Line
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();

    for (const place of places) {
      const isNearest = nearestPlaceId === place.place_id;
      const isSelected = selectedPlaceId === place.place_id;

      const marker = L.marker([place.latitude, place.longitude], {
        icon: createSeblakIcon(isNearest, isSelected),
        zIndexOffset: isSelected ? 800 : isNearest ? 700 : 100,
      });

      const popupContainer = document.createElement('div');
      popupContainer.className = 'min-w-[210px] space-y-1.5 text-left';

      const title = document.createElement('div');
      title.className = 'font-bold text-sm text-[#1F2937] leading-snug';
      title.textContent = place.place_name;
      popupContainer.appendChild(title);

      const meta = document.createElement('div');
      meta.className = 'text-xs text-[#4B5563]';
      const distText =
        place.distance_meters !== null ? `${formatDistance(place.distance_meters)} · ` : '';
      const priceText = place.min_price ? `Mulai ${formatRupiah(place.min_price)}` : '';
      meta.textContent = `${distText}Rating ${place.avg_rating || '-'}${priceText ? ` · ${priceText}` : ''}`;
      popupContainer.appendChild(meta);

      if (isNearest) {
        const tag = document.createElement('div');
        tag.className = 'text-xs font-semibold text-[#DC2626]';
        tag.textContent = 'Paling Dekat Dari Lokasi Anda';
        popupContainer.appendChild(tag);
      }

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className =
        'mt-1 w-full px-3 py-1.5 text-xs font-semibold text-white bg-[#F97316] hover:bg-[#EA580C] rounded-md cursor-pointer';
      btn.textContent = 'Lihat Menu & Detail';
      btn.addEventListener('click', () => {
        onSelectPlaceRef.current(place);
      });
      popupContainer.appendChild(btn);

      marker.bindPopup(popupContainer);
      marker.on('click', () => {
        onSelectPlaceRef.current(place);
      });

      marker.addTo(layer);
    }

    // Connecting polyline to selected or nearest place
    if (routeLineRef.current) {
      routeLineRef.current.remove();
      routeLineRef.current = null;
    }

    const targetPlace =
      places.find((p) => p.place_id === selectedPlaceId) ||
      places.find((p) => p.place_id === nearestPlaceId) ||
      null;

    if (targetPlace) {
      routeLineRef.current = L.polyline(
        [
          [userLocation.lat, userLocation.lng],
          [targetPlace.latitude, targetPlace.longitude],
        ],
        {
          color: '#DC2626',
          weight: 2.5,
          dashArray: '6 6',
          opacity: 0.85,
        }
      ).addTo(map);

      if (targetPlace.distance_meters !== null) {
        routeLineRef.current.bindTooltip(
          `Jarak ke ${targetPlace.place_name}: ${formatDistance(targetPlace.distance_meters)}`,
          { sticky: true }
        );
      }
    }
  }, [places, selectedPlaceId, nearestPlaceId, userLocation]);

  // Pan smoothly when a place is explicitly selected
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;
    const place = places.find((p) => p.place_id === selectedPlaceId);
    if (place) {
      map.panTo([place.latitude, place.longitude], { animate: true });
    }
  }, [selectedPlaceId]);

  const handleRecenter = () => {
    mapRef.current?.setView([userLocation.lat, userLocation.lng], 13, { animate: true });
  };

  return (
    <div className="relative w-full h-full min-h-[420px]">
      <div ref={mapContainerRef} className="w-full h-full z-0" />

      {/* Clean Map Overlay Controls */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col sm:flex-row items-end sm:items-center gap-2">
        <button
          type="button"
          onClick={() => setPickOnClick((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold shadow-sm border transition-colors whitespace-nowrap cursor-pointer ${
            pickOnClick
              ? 'bg-[#F97316] text-white border-[#EA580C]'
              : 'bg-white text-[#1F2937] border-[#FDE68A] hover:bg-[#FFF7ED]'
          }`}
        >
          <MousePointerClick className="w-3.5 h-3.5" />
          <span>{pickOnClick ? 'Klik Peta = Ubah Lokasi (Aktif)' : 'Aktifkan Klik Peta'}</span>
        </button>

        <button
          type="button"
          onClick={handleRecenter}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-white text-[#1F2937] border border-[#FDE68A] hover:bg-[#FFF7ED] shadow-sm whitespace-nowrap cursor-pointer"
        >
          <Crosshair className="w-3.5 h-3.5 text-[#F97316]" />
          <span>Pusatkan</span>
        </button>
      </div>

      {/* Map Legend */}
      <div className="absolute bottom-4 left-3 z-[400] bg-white/95 backdrop-blur-sm border border-[#FDE68A] rounded-xl px-3.5 py-2.5 text-xs text-[#1F2937] shadow-sm flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#1D4ED8] border-2 border-white shadow-sm" />
          <span>Lokasi Anda</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#DC2626]" />
          <span>Terdekat / Dipilih</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="inline-block w-3 h-3 rounded-full bg-[#F97316]" />
          <span>Usaha Seblak</span>
        </div>
      </div>
    </div>
  );
}
