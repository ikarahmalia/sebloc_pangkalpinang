export function normalizePhoneNumber(raw: string): string {
  const digits = String(raw || '').replace(/[^\d+]/g, '').trim();
  if (digits.startsWith('+62')) {
    return '0' + digits.slice(3);
  }
  if (digits.startsWith('62')) {
    return '0' + digits.slice(2);
  }
  return digits.replace(/\+/g, '');
}

export function isValidPhoneNumber(phone: string): boolean {
  const normalized = normalizePhoneNumber(phone);
  return /^08\d{7,13}$/.test(normalized) || /^0\d{8,14}$/.test(normalized);
}

export function isValidOptionalEmail(email?: string | null): boolean {
  if (email === undefined || email === null || String(email).trim() === '') {
    return true;
  }
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email).trim());
}

export function parseCoordinates(latInput: unknown, lngInput: unknown): { lat: number; lng: number } | null {
  if (latInput === undefined || lngInput === undefined || latInput === '' || lngInput === '') {
    return null;
  }
  const lat = Number(latInput);
  const lng = Number(lngInput);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return null;
  }
  return { lat, lng };
}

export const SPICY_LEVELS = [
  'Tidak Pedas',
  'Sedang',
  'Pedas',
  'Ekstra Pedas',
  'Super Pedas',
] as const;
