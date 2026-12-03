export type UserRole = 'admin' | 'user';

export interface User {
  user_id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  role: UserRole;
  created_at?: string;
}

export interface SeblakCategory {
  category_id: number;
  category_name: string;
  place_count?: number;
}

export interface SeblakMenu {
  menu_id: number;
  place_id: number;
  place_name?: string;
  menu_name: string;
  price: number;
  spicy_level: string | null;
  description: string | null;
}

export interface SeblakTopping {
  topping_id: number;
  place_id: number;
  place_name?: string;
  topping_name: string;
  price: number;
}

export interface PlaceReview {
  review_id: number;
  user_id: number;
  place_id: number;
  full_name: string;
  phone_number?: string;
  place_name?: string;
  rating: number;
  review: string | null;
  created_at: string;
}

export interface SeblakPlace {
  place_id: number;
  place_name: string;
  address: string;
  phone_number: string | null;
  opening_hours: string | null;
  description: string | null;
  latitude: number;
  longitude: number;
  distance_meters: number | null;
  avg_rating: number;
  review_count: number;
  categories: SeblakCategory[];
  menus: SeblakMenu[];
  toppings?: SeblakTopping[];
  min_price: number | null;
  max_price: number | null;
  is_favorite?: boolean;
  reviews?: PlaceReview[];
  category_ids?: number[];
  created_at?: string;
  updated_at?: string;
}

export interface FavoriteItem {
  favorite_id: number;
  place_id: number;
  place_name: string;
  address: string;
  phone_number: string | null;
  opening_hours: string | null;
  latitude: number;
  longitude: number;
  avg_rating: number;
  review_count: number;
  created_at: string;
}

export interface AdminStats {
  places: number;
  menus: number;
  categories: number;
  reviews: number;
  avg_rating: number;
  users: number;
}

export interface UserLocation {
  lat: number;
  lng: number;
  label: string;
}
