import { Router } from 'express';
import bcrypt from 'bcryptjs';
import {
  clearAuthCookie,
  optionalAuth,
  requireAdmin,
  requireAuth,
  setAuthCookie,
  signToken,
  type AuthenticatedRequest,
  type JwtUserPayload,
} from '../../backend/src/middleware/auth.js';
import {
  isValidOptionalEmail,
  isValidPhoneNumber,
  normalizePhoneNumber,
  parseCoordinates,
} from '../../backend/src/utils/validation.js';

interface UserRecord {
  user_id: number;
  full_name: string;
  phone_number: string;
  email: string | null;
  password: string;
  role: 'admin' | 'user';
  created_at: string;
}

interface PlaceRecord {
  place_id: number;
  place_name: string;
  address: string;
  phone_number: string | null;
  opening_hours: string | null;
  description: string | null;
  latitude: number;
  longitude: number;
  created_at: string;
  updated_at: string;
}

interface CategoryRecord {
  category_id: number;
  category_name: string;
}

interface PlaceCategoryRecord {
  id: number;
  place_id: number;
  category_id: number;
}

interface MenuRecord {
  menu_id: number;
  place_id: number;
  menu_name: string;
  price: number;
  spicy_level: string | null;
  description: string | null;
}

interface ToppingRecord {
  topping_id: number;
  place_id: number;
  topping_name: string;
  price: number;
}

interface ReviewRecord {
  review_id: number;
  user_id: number;
  place_id: number;
  rating: number;
  review: string | null;
  created_at: string;
}

interface FavoriteRecord {
  favorite_id: number;
  user_id: number;
  place_id: number;
  created_at: string;
}

// MySQL 8.4 ST_Distance_Sphere uses Earth radius = 6370986 meters
function distanceSphereMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6370986;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

const ADMIN_HASH = bcrypt.hashSync('AdminSelboc2026!', 10);
const USER_HASH = bcrypt.hashSync('UserSelboc2026!', 10);
const NOW = new Date().toISOString();

const users: UserRecord[] = [
  {
    user_id: 1,
    full_name: 'Admin SELBOC Pangkalpinang',
    phone_number: '081271000001',
    email: 'admin@selboc.pangkalpinang.id',
    password: ADMIN_HASH,
    role: 'admin',
    created_at: NOW,
  },
  {
    user_id: 2,
    full_name: 'Ika Rahmalia (Mahasiswa)',
    phone_number: '081271000002',
    email: 'mahasiswa@ubb.ac.id',
    password: USER_HASH,
    role: 'user',
    created_at: NOW,
  },
  {
    user_id: 3,
    full_name: 'Rizky Pangkalpinang',
    phone_number: '085267890123',
    email: null,
    password: USER_HASH,
    role: 'user',
    created_at: NOW,
  },
];

const categories: CategoryRecord[] = [
  { category_id: 1, category_name: 'Seblak Kuah' },
  { category_id: 2, category_name: 'Seblak Kering' },
  { category_id: 3, category_name: 'Seblak Prasmanan' },
  { category_id: 4, category_name: 'Seblak Seafood' },
  { category_id: 5, category_name: 'Seblak Pedas' },
  { category_id: 6, category_name: 'Seblak Original' },
];

const places: PlaceRecord[] = [
  { place_id: 1, place_name: 'Jelas Seblak and drink', address: 'Jl. Pahlawan 12, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110001', opening_hours: '10:00 - 22:00 WIB', description: 'Kedai seblak populer di koridor Jl. Pahlawan 12 dengan kuah kencur gurih dan aneka minuman segar untuk mahasiswa.', latitude: -2.1264, longitude: 106.1038, created_at: NOW, updated_at: NOW },
  { place_id: 2, place_name: 'Aneka seblak rasa maknyus HJ.WARSIH', address: 'Unnamed Road, Opas Indah, Kec. Taman Sari, Kota Pangkal Pinang', phone_number: '081271110002', opening_hours: '11:00 - 21:00 WIB', description: 'Warung seblak rumahan dengan racikan bumbu khas dan porsi melimpah di kawasan Opas Indah.', latitude: -2.1135, longitude: 106.1165, created_at: NOW, updated_at: NOW },
  { place_id: 3, place_name: 'Seblak Umi Baturusa 2', address: 'Jl. Depati Hamzah, Air Itam, Kec. Bukitintan, Kota Pangkal Pinang', phone_number: '081271110003', opening_hours: '10:30 - 21:30 WIB', description: 'Cabang favorit area Air Itam dekat kawasan perkantoran dengan pilihan topping ceker, bakso, dan seafood.', latitude: -2.1388, longitude: 106.1542, created_at: NOW, updated_at: NOW },
  { place_id: 4, place_name: 'STAR seBLAK', address: 'Jl. Betutu No.21, RT.002 RW001, Selindung Baru, Kec. Gabek, Kota Pangkal Pinang', phone_number: '081271110004', opening_hours: '11:00 - 22:00 WIB', description: 'Destinasi seblak malam di wilayah Gabek dengan kuah pedas nendang dan pilihan level cabai bertingkat.', latitude: -2.0912, longitude: 106.1118, created_at: NOW, updated_at: NOW },
  { place_id: 5, place_name: 'Warung Seblak Dan Cilok Yulia', address: 'Jl. Kampung Melayu, Bukit Sari, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110005', opening_hours: '10:00 - 20:30 WIB', description: 'Perpaduan seblak kuah hangat dan cilok kenyal favorit pelajar sekitar Bukit Sari.', latitude: -2.1168, longitude: 106.1062, created_at: NOW, updated_at: NOW },
  { place_id: 6, place_name: 'SEBLAK PRASMANAN ARINI', address: 'Jl. Usman Ambon, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110006', opening_hours: '10:00 - 22:00 WIB', description: 'Konsep prasmanan bebas pilih puluhan topping dumpling, chikuwa, mie, dan kerupuk sesuai budget.', latitude: -2.1246, longitude: 106.1024, created_at: NOW, updated_at: NOW },
  { place_id: 7, place_name: 'Seblak della', address: 'Jl. Masjid, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110007', opening_hours: '11:00 - 21:00 WIB', description: 'Seblak kuah dan kering dengan cita rasa kencur autentik serta harga ramah kantong.', latitude: -2.1255, longitude: 106.1069, created_at: NOW, updated_at: NOW },
  { place_id: 8, place_name: 'WARUNG SEBLAK TETEH', address: 'Jl. Moh. Toyib, Pintu Air, Kec. Rangkui, Kota Pangkal Pinang', phone_number: '081271110008', opening_hours: '10:30 - 21:30 WIB', description: 'Cita rasa seblak asli Sunda racikan Teteh dengan sambal rawit segar dan kuah gurih.', latitude: -2.1328, longitude: 106.1088, created_at: NOW, updated_at: NOW },
  { place_id: 9, place_name: 'Seblak Maharasa', address: 'Pintu Air, Kec. Rangkui, Kota Pangkal Pinang', phone_number: '081271110009', opening_hours: '11:00 - 22:00 WIB', description: 'Menawarkan varian seblak original hingga ekstra pedas dengan topping tulang rangu dan cuanki.', latitude: -2.1342, longitude: 106.1072, created_at: NOW, updated_at: NOW },
  { place_id: 10, place_name: 'Seblak Yummy Yami Pangkalpinang', address: 'Jl. Fatmawati, Tua Tunu, Kampak, Kota Pangkal Pinang', phone_number: '081271110010', opening_hours: '11:00 - 22:00 WIB', description: 'Spot nongkrong anak muda area Kampak & Tua Tunu dengan sajian seblak seafood dan prasmanan.', latitude: -2.1065, longitude: 106.0715, created_at: NOW, updated_at: NOW },
  { place_id: 11, place_name: 'SEBLAK PARASMANAN Ayuk Mila', address: 'Jl. Pahlawan 12, Keramat, Kec. Rangkui, Kota Pangkal Pinang', phone_number: '081271110011', opening_hours: '10:00 - 22:00 WIB', description: 'Prasmanan seblak lengkap dengan pilihan kuah original, kuah jeletot, dan seblak nyemek.', latitude: -2.1384, longitude: 106.0968, created_at: NOW, updated_at: NOW },
  { place_id: 12, place_name: 'Seblak Asli Bandung Cabang 3', address: 'Jl. Batin Iso, Keramat, Kec. Rangkui, Kota Pangkal Pinang', phone_number: '081271110012', opening_hours: '10:00 - 21:30 WIB', description: 'Resep otentik Bandung dengan kerupuk oren kenyal, makaroni, siomay kering, dan batagor.', latitude: -2.1415, longitude: 106.0942, created_at: NOW, updated_at: NOW },
  { place_id: 13, place_name: 'Hi Shakura', address: 'Ruko warna putih, Jl. Pahlawan 12 Jl. Gandaria I No.Simpang 4, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110013', opening_hours: '11:00 - 22:30 WIB', description: 'Tempat nyaman di ruko putih Simpang 4 Gandaria dengan menu seblak modern, seafood, dan minuman kekinian.', latitude: -2.1279, longitude: 106.1018, created_at: NOW, updated_at: NOW },
  { place_id: 14, place_name: 'Nyablak Seblak pgk', address: 'Jl. Letkol Saleh Ode, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', phone_number: '081271110014', opening_hours: '12:00 - 22:00 WIB', description: 'Spesialis seblak pedas berlevel dan seblak kering renyah yang digemari pencinta pedas Pangkalpinang.', latitude: -2.1228, longitude: 106.1046, created_at: NOW, updated_at: NOW },
  { place_id: 15, place_name: 'Warung seblak mamah wildan', address: 'Jl. AIPDA Rebuin, Batin Tikal, Kec. Taman Sari, Kota Pangkal Pinang', phone_number: '081271110015', opening_hours: '10:00 - 20:30 WIB', description: 'Warung seblak tengah kota dekat Taman Sari dengan kuah rempah wangi dan harga ekonomis.', latitude: -2.1186, longitude: 106.1095, created_at: NOW, updated_at: NOW },
  { place_id: 16, place_name: 'Esensi Seblak', address: 'Jl. Balai, Gedung Nasional, Kec. Taman Sari, Kota Pangkal Pinang', phone_number: '081271110016', opening_hours: '10:30 - 22:00 WIB', description: 'Seblak kekinian di pusat Kota Pangkalpinang dekat Gedung Nasional dengan pilihan kuah creamy dan pedas.', latitude: -2.1248, longitude: 106.1084, created_at: NOW, updated_at: NOW },
];

const placeCategoryPairs: Array<[number, number]> = [
  [1, 1], [1, 5], [1, 6],
  [2, 1], [2, 6],
  [3, 1], [3, 4], [3, 5],
  [4, 1], [4, 5],
  [5, 1], [5, 6],
  [6, 3], [6, 1], [6, 5],
  [7, 1], [7, 2], [7, 6],
  [8, 1], [8, 5], [8, 6],
  [9, 1], [9, 5],
  [10, 3], [10, 4], [10, 5],
  [11, 3], [11, 1], [11, 5],
  [12, 6], [12, 1], [12, 2],
  [13, 4], [13, 3], [13, 1],
  [14, 5], [14, 2], [14, 1],
  [15, 1], [15, 6],
  [16, 1], [16, 4], [16, 3],
];

const placeCategories: PlaceCategoryRecord[] = placeCategoryPairs.map(([place_id, category_id], idx) => ({
  id: idx + 1,
  place_id,
  category_id,
}));

const menus: MenuRecord[] = [
  { menu_id: 1, place_id: 1, menu_name: 'Seblak Komplit Spesial', price: 16000, spicy_level: 'Pedas', description: 'Kerupuk, makaroni, sosis, bakso, telur, dan ceker empuk.' },
  { menu_id: 2, place_id: 1, menu_name: 'Seblak Ceker Mercon', price: 18000, spicy_level: 'Ekstra Pedas', description: 'Kuah merah kencur dengan 5 ceker empuk dan cabai rawit ulek.' },
  { menu_id: 3, place_id: 1, menu_name: 'Es Teh Leci / Jeruk Kunci', price: 6000, spicy_level: 'Tidak Pedas', description: 'Minuman pendamping segar penawar pedas.' },
  { menu_id: 4, place_id: 2, menu_name: 'Seblak Maknyus Original', price: 12000, spicy_level: 'Sedang', description: 'Racikan khas Hj. Warsih dengan telur orak-arik dan sayuran segar.' },
  { menu_id: 5, place_id: 2, menu_name: 'Seblak Bakso Sosis Kuah', price: 15000, spicy_level: 'Pedas', description: 'Tambahan irisan bakso sapi dan sosis jumbo.' },
  { menu_id: 6, place_id: 3, menu_name: 'Seblak Umi Seafood Udang', price: 24000, spicy_level: 'Pedas', description: 'Isian udang segar, cumi, bakso ikan, dan kerupuk basah.' },
  { menu_id: 7, place_id: 3, menu_name: 'Seblak Tulang & Ceker', price: 17000, spicy_level: 'Ekstra Pedas', description: 'Kuah gurih kaya kaldu dengan tulang dan ceker ayam.' },
  { menu_id: 8, place_id: 4, menu_name: 'Star Seblak Level Max', price: 18000, spicy_level: 'Super Pedas', description: 'Tantangan level 5 dengan cabai rawit merah pilihan.' },
  { menu_id: 9, place_id: 4, menu_name: 'Star Seblak Mie Kuah', price: 14000, spicy_level: 'Sedang', description: 'Paduan mie kuning, kerupuk mawar, dan pangsit goreng.' },
  { menu_id: 10, place_id: 5, menu_name: 'Seblak Cilok Kuah Kencur', price: 13000, spicy_level: 'Sedang', description: 'Kombinasi seblak hangat dengan cilok isi daging khas Yulia.' },
  { menu_id: 11, place_id: 5, menu_name: 'Seblak Original Hemat', price: 10000, spicy_level: 'Tidak Pedas', description: 'Cocok untuk penyuka rasa gurih tanpa cabai.' },
  { menu_id: 12, place_id: 6, menu_name: 'Paket Prasmanan Hemat (5 Topping)', price: 15000, spicy_level: 'Pedas', description: 'Pilih bebas 5 topping favorit seperti chikuwa, dumpling, dan odeng.' },
  { menu_id: 13, place_id: 6, menu_name: 'Paket Prasmanan Puas (8 Topping)', price: 22000, spicy_level: 'Ekstra Pedas', description: 'Bebas ambil 8 topping lengkap dengan mie dan telur.' },
  { menu_id: 14, place_id: 7, menu_name: 'Seblak Kering Kriuk Pedas', price: 12000, spicy_level: 'Pedas', description: 'Seblak kering renyah dengan taburan bumbu cikruh daun jeruk.' },
  { menu_id: 15, place_id: 7, menu_name: 'Seblak Della Kuah Ori', price: 13000, spicy_level: 'Sedang', description: 'Kuah hangat gurih dengan isian komplit harian.' },
  { menu_id: 16, place_id: 8, menu_name: 'Seblak Teteh Khas Sunda', price: 15000, spicy_level: 'Pedas', description: 'Aroma kencur kuat dengan cuanki lidah dan siomay kering.' },
  { menu_id: 17, place_id: 8, menu_name: 'Seblak Teteh Ceker Kuah', price: 17000, spicy_level: 'Ekstra Pedas', description: 'Kuah pedas mantap dengan ceker lunak.' },
  { menu_id: 18, place_id: 9, menu_name: 'Seblak Maharasa Tulang Rangu', price: 19000, spicy_level: 'Pedas', description: 'Dilengkapi bakso aci tulang rangu yang renyah.' },
  { menu_id: 19, place_id: 9, menu_name: 'Seblak Maharasa Komplit', price: 16000, spicy_level: 'Sedang', description: 'Isian kerupuk, makaroni, sosis, telur, dan sawi.' },
  { menu_id: 20, place_id: 10, menu_name: 'Seblak Seafood Yummy', price: 25000, spicy_level: 'Pedas', description: 'Cumi, udang, kerang, dan dumpling keju dalam satu mangkuk.' },
  { menu_id: 21, place_id: 10, menu_name: 'Seblak Prasmanan Kampak', price: 18000, spicy_level: 'Ekstra Pedas', description: 'Ambil topping sepuasnya dengan kuah pedas gurih.' },
  { menu_id: 22, place_id: 11, menu_name: 'Prasmanan Ayuk Mila Kuah Jeletot', price: 20000, spicy_level: 'Super Pedas', description: 'Kuah merah pekat ekstra rawit dengan aneka frozen food.' },
  { menu_id: 23, place_id: 11, menu_name: 'Prasmanan Ayuk Mila Original', price: 15000, spicy_level: 'Tidak Pedas', description: 'Pilihan aman dan gurih untuk semua kalangan.' },
  { menu_id: 24, place_id: 12, menu_name: 'Seblak Asli Bandung Komplit', price: 16000, spicy_level: 'Sedang', description: 'Kerupuk oren khas Bandung, batagor, siomay, dan ceker.' },
  { menu_id: 25, place_id: 12, menu_name: 'Seblak Kering Bandung', price: 13000, spicy_level: 'Pedas', description: 'Ditumis kering dengan bumbu pedas manis dan daun jeruk.' },
  { menu_id: 26, place_id: 13, menu_name: 'Shakura Seafood Special Bowl', price: 26000, spicy_level: 'Pedas', description: 'Udang kupas, crabstick, fish roll, dan kerupuk kenyal.' },
  { menu_id: 27, place_id: 13, menu_name: 'Shakura Seblak Prasmanan Premium', price: 22000, spicy_level: 'Sedang', description: 'Pilihan topping premium di area ruko yang nyaman.' },
  { menu_id: 28, place_id: 14, menu_name: 'Nyablak Level 5 Halilintar', price: 18000, spicy_level: 'Super Pedas', description: 'Ekstra pedas khusus pencinta cabai di Pangkalpinang.' },
  { menu_id: 29, place_id: 14, menu_name: 'Nyablak Kering Makaroni', price: 12000, spicy_level: 'Ekstra Pedas', description: 'Camilan seblak kering renyah berbumbu pedas.' },
  { menu_id: 30, place_id: 15, menu_name: 'Seblak Mamah Wildan Hemat', price: 12000, spicy_level: 'Sedang', description: 'Porsi pas untuk makan siang dengan telur dan kerupuk.' },
  { menu_id: 31, place_id: 15, menu_name: 'Seblak Kuah Sosis Bakso', price: 15000, spicy_level: 'Pedas', description: 'Kuah rempah kencur dengan potongan bakso dan sosis.' },
  { menu_id: 32, place_id: 16, menu_name: 'Esensi Seblak Creamy Pedas', price: 21000, spicy_level: 'Pedas', description: 'Kuah gurih creamy berpadu cabai ulek dan topping daging.' },
  { menu_id: 33, place_id: 16, menu_name: 'Esensi Seblak Seafood Komplit', price: 26000, spicy_level: 'Ekstra Pedas', description: 'Udang, cumi, dan dumpling keju kuah kental.' },
];

const toppingCatalog: Array<{ topping_name: string; price: number }> = [
  { topping_name: 'Dumpling', price: 3000 },
  { topping_name: 'Sosis', price: 3000 },
  { topping_name: 'Sayur Sawi', price: 2000 },
  { topping_name: 'Jamur Enoki', price: 2000 },
  { topping_name: 'Jamur Salju', price: 2000 },
  { topping_name: 'Mie Instan', price: 2000 },
  { topping_name: 'Mie Biasa', price: 2000 },
  { topping_name: 'Bihun', price: 2000 },
  { topping_name: 'Kwetiaw', price: 2000 },
  { topping_name: 'Telur', price: 2000 },
  { topping_name: 'Kerupuk Oren', price: 2000 },
  { topping_name: 'Kerupuk Mawar Putih', price: 2000 },
  { topping_name: 'Kerupuk Mawar Warna-warni', price: 2000 },
  { topping_name: 'Kerupuk Bawang', price: 2000 },
  { topping_name: 'Kerupuk Tangga', price: 2000 },
  { topping_name: 'Kerupuk Siput', price: 2000 },
  { topping_name: 'Cirawang Pedas', price: 2000 },
  { topping_name: 'Cirawang Ori', price: 2000 },
  { topping_name: 'Makaroni', price: 2000 },
  { topping_name: 'Bakso Ayam', price: 2000 },
  { topping_name: 'Bakso Sapi', price: 2000 },
  { topping_name: 'Odeng', price: 2000 },
  { topping_name: 'Tahu Bakso', price: 2000 },
  { topping_name: 'Ceker Ayam', price: 2000 },
  { topping_name: 'Sayap Ayam', price: 2000 },
  { topping_name: 'Tulang Ayam', price: 2000 },
  { topping_name: 'Pakcoy', price: 2000 },
  { topping_name: 'Jamur Kuping', price: 2000 },
  { topping_name: 'Cuanki Lidah', price: 2000 },
  { topping_name: 'Cuanki Tahu', price: 2000 },
  { topping_name: 'Siomay Kering', price: 2000 },
  { topping_name: 'Pilus', price: 2000 },
  { topping_name: 'Otak-otak Singapur', price: 2000 },
  { topping_name: 'Sosis Jumbo', price: 2000 },
  { topping_name: 'Bakso Ikan', price: 2000 },
  { topping_name: 'Dimsum', price: 2000 },
  { topping_name: 'Fishroll', price: 2000 },
  { topping_name: 'Shrimp Roll', price: 2000 },
  { topping_name: 'Bola Lobster', price: 2000 },
  { topping_name: 'Fish Cake', price: 2000 },
  { topping_name: 'Flower Twister', price: 2000 },
];

const toppings: ToppingRecord[] = [6, 10, 11, 13, 16].flatMap((place_id, placeIndex) =>
  toppingCatalog.map((topping, toppingIndex) => ({
    topping_id: placeIndex * toppingCatalog.length + toppingIndex + 1,
    place_id,
    ...topping,
  }))
);

const reviews: ReviewRecord[] = [
  { review_id: 1, user_id: 2, place_id: 1, rating: 5, review: 'Kuah kencurnya berasa banget, tempatnya strategis di Jl. Pahlawan 12!', created_at: NOW },
  { review_id: 2, user_id: 3, place_id: 6, rating: 5, review: 'Toping prasmanannya lengkap dan bersih, cocok buat mahasiswa.', created_at: NOW },
  { review_id: 3, user_id: 2, place_id: 13, rating: 4, review: 'Ruko nyaman buat nongkrong bareng teman, seblak seafood-nya segar.', created_at: NOW },
  { review_id: 4, user_id: 3, place_id: 14, rating: 5, review: 'Buat yang suka pedas wajib coba Nyablak level tingginya!', created_at: NOW },
  { review_id: 5, user_id: 2, place_id: 16, rating: 5, review: 'Lokasinya di pusat kota dekat Gedung Nasional, rasanya konsisten enak.', created_at: NOW },
];

const favorites: FavoriteRecord[] = [
  { favorite_id: 1, user_id: 2, place_id: 1, created_at: NOW },
  { favorite_id: 2, user_id: 2, place_id: 6, created_at: NOW },
  { favorite_id: 3, user_id: 2, place_id: 16, created_at: NOW },
];

let nextIds = {
  user: 4,
  place: 17,
  category: 7,
  placeCategory: placeCategories.length + 1,
  menu: 34,
  topping: toppings.length + 1,
  review: 6,
  favorite: 4,
};

function enrichPlace(p: PlaceRecord, userId?: number, userLat?: number, userLng?: number) {
  const placeCats = placeCategories
    .filter((pc) => pc.place_id === p.place_id)
    .map((pc) => categories.find((c) => c.category_id === pc.category_id))
    .filter((c): c is CategoryRecord => Boolean(c));

  const placeMenus = menus
    .filter((m) => m.place_id === p.place_id)
    .sort((a, b) => a.price - b.price);
  const placeToppings = toppings
    .filter((topping) => topping.place_id === p.place_id)
    .sort((a, b) => a.topping_name.localeCompare(b.topping_name));

  const placeReviews = reviews.filter((r) => r.place_id === p.place_id);
  const avgRating =
    placeReviews.length > 0
      ? Number((placeReviews.reduce((acc, r) => acc + r.rating, 0) / placeReviews.length).toFixed(1))
      : 0;

  const prices = placeMenus.map((m) => m.price);
  const distanceMeters =
    userLat !== undefined && userLng !== undefined
      ? distanceSphereMeters(userLat, userLng, p.latitude, p.longitude)
      : null;

  return {
    ...p,
    distance_meters: distanceMeters,
    avg_rating: avgRating,
    review_count: placeReviews.length,
    categories: placeCats,
    menus: placeMenus,
    toppings: placeToppings,
    min_price: prices.length > 0 ? Math.min(...prices) : null,
    max_price: prices.length > 0 ? Math.max(...prices) : null,
    is_favorite: userId ? favorites.some((f) => f.user_id === userId && f.place_id === p.place_id) : false,
  };
}

export function createPreviewApiRouter(): Router {
  const api = Router();

  api.get('/health', (_req, res) => {
    res.json({ status: 'ok', database: 'preview-geospatial-store' });
  });

  // Auth
  api.post('/auth/register', async (req, res) => {
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const password = String(req.body?.password || '');

    if (fullName.length < 2) {
      res.status(400).json({ message: 'Nama lengkap minimal 2 karakter.' });
      return;
    }
    if (!isValidPhoneNumber(rawPhone)) {
      res.status(400).json({ message: 'Nomor HP tidak valid. Gunakan format Indonesia (contoh: 081234567890).' });
      return;
    }
    if (!isValidOptionalEmail(rawEmail)) {
      res.status(400).json({ message: 'Format email tidak valid.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ message: 'Password minimal 6 karakter.' });
      return;
    }

    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;

    if (users.some((u) => u.phone_number === phone)) {
      res.status(409).json({ message: 'Nomor HP sudah terdaftar. Silakan masuk atau gunakan nomor lain.' });
      return;
    }
    if (email && users.some((u) => u.email === email)) {
      res.status(409).json({ message: 'Email sudah digunakan oleh akun lain.' });
      return;
    }

    const hash = await bcrypt.hash(password, 10);
    const user: UserRecord = {
      user_id: nextIds.user++,
      full_name: fullName,
      phone_number: phone,
      email,
      password: hash,
      role: 'user',
      created_at: new Date().toISOString(),
    };
    users.push(user);

    const payload: JwtUserPayload = {
      user_id: user.user_id,
      full_name: user.full_name,
      phone_number: user.phone_number,
      email: user.email,
      role: user.role,
    };
    const token = signToken(payload);
    setAuthCookie(res, token);
    res.status(201).json({ token, user: payload });
  });

  api.post('/auth/login', async (req, res) => {
    const rawPhone = String(req.body?.phone_number || '').trim();
    const password = String(req.body?.password || '');
    if (!rawPhone || !password) {
      res.status(400).json({ message: 'Nomor HP dan password wajib diisi.' });
      return;
    }
    const phone = normalizePhoneNumber(rawPhone);
    const user = users.find((u) => u.phone_number === phone);
    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ message: 'Nomor HP atau password salah.' });
      return;
    }

    const payload: JwtUserPayload = {
      user_id: user.user_id,
      full_name: user.full_name,
      phone_number: user.phone_number,
      email: user.email,
      role: user.role,
    };
    const token = signToken(payload);
    setAuthCookie(res, token);
    res.json({ token, user: payload });
  });

  api.post('/auth/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ message: 'Berhasil keluar.' });
  });

  api.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const user = users.find((u) => u.user_id === req.user!.user_id);
    if (!user) {
      clearAuthCookie(res);
      res.status(401).json({ message: 'Akun tidak ditemukan.' });
      return;
    }
    const payload: JwtUserPayload = {
      user_id: user.user_id,
      full_name: user.full_name,
      phone_number: user.phone_number,
      email: user.email,
      role: user.role,
    };
    const token = signToken(payload);
    res.json({ user: payload, token });
  });

  // Categories
  api.get('/categories', (_req, res) => {
    res.json({
      categories: categories.map((c) => ({
        ...c,
        place_count: placeCategories.filter((pc) => pc.category_id === c.category_id).length,
      })),
    });
  });

  // Places
  api.get('/places', optionalAuth, (req: AuthenticatedRequest, res) => {
    const q = String(req.query.q || '').trim().toLowerCase();
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : null;
    const spicyLevel = String(req.query.spicyLevel || '').trim();
    const maxPrice = req.query.maxPrice ? Number(req.query.maxPrice) : null;
    const radiusKm = req.query.radius ? Number(req.query.radius) : null;
    const sort = String(req.query.sort || 'nearest');
    const coords = parseCoordinates(req.query.lat, req.query.lng);

    let list = places.map((p) => enrichPlace(p, req.user?.user_id, coords?.lat, coords?.lng));

    if (q) {
      list = list.filter(
        (p) =>
          p.place_name.toLowerCase().includes(q) ||
          p.address.toLowerCase().includes(q) ||
          (p.description || '').toLowerCase().includes(q) ||
          p.menus.some(
            (m) => m.menu_name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q)
          )
      );
    }

    if (categoryId && Number.isFinite(categoryId)) {
      list = list.filter((p) => p.categories.some((c) => c.category_id === categoryId));
    }

    if (spicyLevel) {
      list = list.filter((p) => p.menus.some((m) => m.spicy_level === spicyLevel));
    }

    if (maxPrice && Number.isFinite(maxPrice) && maxPrice > 0) {
      list = list.filter((p) => p.menus.some((m) => m.price <= maxPrice));
    }

    if (coords && radiusKm && Number.isFinite(radiusKm) && radiusKm > 0) {
      list = list.filter((p) => p.distance_meters !== null && p.distance_meters <= radiusKm * 1000);
    }

    if (sort === 'nearest' && coords) {
      list.sort((a, b) => (a.distance_meters ?? 0) - (b.distance_meters ?? 0) || b.avg_rating - a.avg_rating);
    } else if (sort === 'rating') {
      list.sort((a, b) => b.avg_rating - a.avg_rating || b.review_count - a.review_count);
    } else if (sort === 'name') {
      list.sort((a, b) => a.place_name.localeCompare(b.place_name));
    } else if (coords) {
      list.sort((a, b) => (a.distance_meters ?? 0) - (b.distance_meters ?? 0));
    }

    res.json({ places: list });
  });

  api.get('/places/:id', optionalAuth, (req: AuthenticatedRequest, res) => {
    const placeId = Number(req.params.id);
    const coords = parseCoordinates(req.query.lat, req.query.lng);
    const place = places.find((p) => p.place_id === placeId);
    if (!place) {
      res.status(404).json({ message: 'Tempat seblak tidak ditemukan.' });
      return;
    }

    const placeReviews = reviews
      .filter((r) => r.place_id === placeId)
      .sort((a, b) => b.review_id - a.review_id)
      .map((r) => ({
        ...r,
        full_name: users.find((u) => u.user_id === r.user_id)?.full_name || 'Pengguna SELBOC',
      }));

    res.json({
      place: {
        ...enrichPlace(place, req.user?.user_id, coords?.lat, coords?.lng),
        reviews: placeReviews,
      },
    });
  });

  api.post('/places/:id/reviews', requireAuth, (req: AuthenticatedRequest, res) => {
    const placeId = Number(req.params.id);
    const rating = Number(req.body?.rating);
    const review = req.body?.review ? String(req.body.review).trim() : null;

    if (!places.some((p) => p.place_id === placeId)) {
      res.status(404).json({ message: 'Tempat seblak tidak ditemukan.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating harus berupa angka bulat antara 1 sampai 5.' });
      return;
    }

    const record: ReviewRecord = {
      review_id: nextIds.review++,
      user_id: req.user!.user_id,
      place_id: placeId,
      rating,
      review,
      created_at: new Date().toISOString(),
    };
    reviews.push(record);
    res.status(201).json({
      review: {
        ...record,
        full_name: req.user!.full_name,
      },
    });
  });

  // Favorites
  api.get('/favorites', requireAuth, (req: AuthenticatedRequest, res) => {
    const userFavs = favorites
      .filter((f) => f.user_id === req.user!.user_id)
      .map((f) => {
        const p = places.find((pl) => pl.place_id === f.place_id);
        if (!p) return null;
        const enriched = enrichPlace(p, req.user!.user_id);
        return {
          favorite_id: f.favorite_id,
          place_id: p.place_id,
          created_at: f.created_at,
          place_name: p.place_name,
          address: p.address,
          phone_number: p.phone_number,
          opening_hours: p.opening_hours,
          latitude: p.latitude,
          longitude: p.longitude,
          avg_rating: enriched.avg_rating,
          review_count: enriched.review_count,
        };
      })
      .filter(Boolean);
    res.json({ favorites: userFavs });
  });

  api.post('/favorites/:placeId', requireAuth, (req: AuthenticatedRequest, res) => {
    const placeId = Number(req.params.placeId);
    if (!favorites.some((f) => f.user_id === req.user!.user_id && f.place_id === placeId)) {
      favorites.push({
        favorite_id: nextIds.favorite++,
        user_id: req.user!.user_id,
        place_id: placeId,
        created_at: new Date().toISOString(),
      });
    }
    res.status(201).json({ message: 'Ditambahkan ke favorit.', place_id: placeId, is_favorite: true });
  });

  api.delete('/favorites/:placeId', requireAuth, (req: AuthenticatedRequest, res) => {
    const placeId = Number(req.params.placeId);
    const idx = favorites.findIndex((f) => f.user_id === req.user!.user_id && f.place_id === placeId);
    if (idx >= 0) favorites.splice(idx, 1);
    res.json({ message: 'Dihapus dari favorit.', place_id: placeId, is_favorite: false });
  });

  // Admin CRUD
  const admin = Router();
  admin.use(requireAuth, requireAdmin);

  admin.get('/stats', (_req, res) => {
    const avg =
      reviews.length > 0
        ? Number((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length).toFixed(1))
        : 0;
    res.json({
      stats: {
        places: places.length,
        menus: menus.length,
        categories: categories.length,
        reviews: reviews.length,
        avg_rating: avg,
        users: users.length,
      },
    });
  });

  admin.get('/places', (_req, res) => {
    res.json({
      places: [...places]
        .sort((a, b) => b.place_id - a.place_id)
        .map((p) => ({
          ...p,
          category_ids: placeCategories.filter((pc) => pc.place_id === p.place_id).map((pc) => pc.category_id),
        })),
    });
  });

  admin.post('/places', (req, res) => {
    const placeName = String(req.body?.place_name || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneNumber = req.body?.phone_number ? String(req.body.phone_number).trim() : null;
    const openingHours = req.body?.opening_hours ? String(req.body.opening_hours).trim() : null;
    const description = req.body?.description ? String(req.body.description).trim() : null;
    const coords = parseCoordinates(req.body?.latitude, req.body?.longitude);
    const categoryIds: number[] = Array.isArray(req.body?.category_ids)
      ? req.body.category_ids.map(Number).filter((n: number) => Number.isInteger(n) && n > 0)
      : [];

    if (!placeName || !address || !coords) {
      res.status(400).json({ message: 'Nama usaha, alamat, latitude, dan longitude wajib diisi.' });
      return;
    }

    const newPlace: PlaceRecord = {
      place_id: nextIds.place++,
      place_name: placeName,
      address,
      phone_number: phoneNumber,
      opening_hours: openingHours,
      description,
      latitude: coords.lat,
      longitude: coords.lng,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    places.push(newPlace);

    for (const catId of categoryIds) {
      if (!placeCategories.some((pc) => pc.place_id === newPlace.place_id && pc.category_id === catId)) {
        placeCategories.push({ id: nextIds.placeCategory++, place_id: newPlace.place_id, category_id: catId });
      }
    }
    res.status(201).json({ place_id: newPlace.place_id, message: 'Tempat seblak berhasil ditambahkan.' });
  });

  admin.put('/places/:id', (req, res) => {
    const placeId = Number(req.params.id);
    const idx = places.findIndex((p) => p.place_id === placeId);
    if (idx < 0) {
      res.status(404).json({ message: 'Tempat tidak ditemukan.' });
      return;
    }
    const placeName = String(req.body?.place_name || '').trim();
    const address = String(req.body?.address || '').trim();
    const coords = parseCoordinates(req.body?.latitude, req.body?.longitude);
    if (!placeName || !address || !coords) {
      res.status(400).json({ message: 'Data tempat tidak valid.' });
      return;
    }

    places[idx] = {
      ...places[idx],
      place_name: placeName,
      address,
      phone_number: req.body?.phone_number ? String(req.body.phone_number).trim() : null,
      opening_hours: req.body?.opening_hours ? String(req.body.opening_hours).trim() : null,
      description: req.body?.description ? String(req.body.description).trim() : null,
      latitude: coords.lat,
      longitude: coords.lng,
      updated_at: new Date().toISOString(),
    };

    if (Array.isArray(req.body?.category_ids)) {
      for (let i = placeCategories.length - 1; i >= 0; i--) {
        if (placeCategories[i].place_id === placeId) placeCategories.splice(i, 1);
      }
      for (const catId of req.body.category_ids.map(Number)) {
        if (Number.isInteger(catId) && catId > 0) {
          placeCategories.push({ id: nextIds.placeCategory++, place_id: placeId, category_id: catId });
        }
      }
    }

    res.json({ message: 'Data tempat seblak berhasil diperbarui.' });
  });

  admin.delete('/places/:id', (req, res) => {
    const placeId = Number(req.params.id);
    const idx = places.findIndex((p) => p.place_id === placeId);
    if (idx >= 0) places.splice(idx, 1);
    for (let i = placeCategories.length - 1; i >= 0; i--) {
      if (placeCategories[i].place_id === placeId) placeCategories.splice(i, 1);
    }
    for (let i = menus.length - 1; i >= 0; i--) {
      if (menus[i].place_id === placeId) menus.splice(i, 1);
    }
    for (let i = toppings.length - 1; i >= 0; i--) {
      if (toppings[i].place_id === placeId) toppings.splice(i, 1);
    }
    for (let i = reviews.length - 1; i >= 0; i--) {
      if (reviews[i].place_id === placeId) reviews.splice(i, 1);
    }
    for (let i = favorites.length - 1; i >= 0; i--) {
      if (favorites[i].place_id === placeId) favorites.splice(i, 1);
    }
    res.json({ message: 'Tempat seblak berhasil dihapus.' });
  });

  admin.get('/categories', (_req, res) => {
    res.json({
      categories: categories.map((c) => ({
        ...c,
        place_count: placeCategories.filter((pc) => pc.category_id === c.category_id).length,
      })),
    });
  });

  admin.post('/categories', (req, res) => {
    const name = String(req.body?.category_name || '').trim();
    if (!name) {
      res.status(400).json({ message: 'Nama kategori wajib diisi.' });
      return;
    }
    if (categories.some((c) => c.category_name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ message: 'Kategori sudah ada.' });
      return;
    }
    const cat = { category_id: nextIds.category++, category_name: name };
    categories.push(cat);
    res.status(201).json(cat);
  });

  admin.put('/categories/:id', (req, res) => {
    const id = Number(req.params.id);
    const name = String(req.body?.category_name || '').trim();
    const cat = categories.find((c) => c.category_id === id);
    if (!cat || !name) {
      res.status(400).json({ message: 'Data kategori tidak valid.' });
      return;
    }
    cat.category_name = name;
    res.json({ message: 'Kategori diperbarui.' });
  });

  admin.delete('/categories/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = categories.findIndex((c) => c.category_id === id);
    if (idx >= 0) categories.splice(idx, 1);
    for (let i = placeCategories.length - 1; i >= 0; i--) {
      if (placeCategories[i].category_id === id) placeCategories.splice(i, 1);
    }
    res.json({ message: 'Kategori dihapus.' });
  });

  admin.get('/place-categories', (_req, res) => {
    res.json({
      place_categories: placeCategories.map((pc) => ({
        ...pc,
        place_name: places.find((p) => p.place_id === pc.place_id)?.place_name || '-',
        category_name: categories.find((c) => c.category_id === pc.category_id)?.category_name || '-',
      })),
    });
  });

  admin.post('/place-categories', (req, res) => {
    const placeId = Number(req.body?.place_id);
    const categoryId = Number(req.body?.category_id);
    if (placeCategories.some((pc) => pc.place_id === placeId && pc.category_id === categoryId)) {
      res.status(409).json({ message: 'Relasi kategori sudah ada.' });
      return;
    }
    const rec = { id: nextIds.placeCategory++, place_id: placeId, category_id: categoryId };
    placeCategories.push(rec);
    res.status(201).json({ id: rec.id, message: 'Relasi kategori ditambahkan.' });
  });

  admin.delete('/place-categories/:id', (req, res) => {
    const id = Number(req.params.id);
    const idx = placeCategories.findIndex((pc) => pc.id === id);
    if (idx >= 0) placeCategories.splice(idx, 1);
    res.json({ message: 'Relasi kategori dihapus.' });
  });

  admin.get('/menus', (_req, res) => {
    res.json({
      menus: [...menus]
        .sort((a, b) => b.menu_id - a.menu_id)
        .map((m) => ({
          ...m,
          place_name: places.find((p) => p.place_id === m.place_id)?.place_name || '-',
        })),
    });
  });

  admin.post('/menus', (req, res) => {
    const placeId = Number(req.body?.place_id);
    const menuName = String(req.body?.menu_name || '').trim();
    const price = Number(req.body?.price);
    if (!Number.isInteger(placeId) || !menuName || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Data menu tidak valid.' });
      return;
    }
    const menu: MenuRecord = {
      menu_id: nextIds.menu++,
      place_id: placeId,
      menu_name: menuName,
      price,
      spicy_level: req.body?.spicy_level ? String(req.body.spicy_level).trim() : null,
      description: req.body?.description ? String(req.body.description).trim() : null,
    };
    menus.push(menu);
    res.status(201).json({ menu_id: menu.menu_id, message: 'Menu berhasil ditambahkan.' });
  });

  admin.put('/menus/:id', (req, res) => {
    const menuId = Number(req.params.id);
    const idx = menus.findIndex((m) => m.menu_id === menuId);
    const placeId = Number(req.body?.place_id);
    const menuName = String(req.body?.menu_name || '').trim();
    const price = Number(req.body?.price);
    if (idx < 0 || !Number.isInteger(placeId) || !menuName || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Data menu tidak valid.' });
      return;
    }
    menus[idx] = {
      menu_id: menuId,
      place_id: placeId,
      menu_name: menuName,
      price,
      spicy_level: req.body?.spicy_level ? String(req.body.spicy_level).trim() : null,
      description: req.body?.description ? String(req.body.description).trim() : null,
    };
    res.json({ message: 'Menu diperbarui.' });
  });

  admin.delete('/menus/:id', (req, res) => {
    const menuId = Number(req.params.id);
    const idx = menus.findIndex((m) => m.menu_id === menuId);
    if (idx >= 0) menus.splice(idx, 1);
    res.json({ message: 'Menu dihapus.' });
  });

  admin.get('/toppings', (_req, res) => {
    res.json({
      toppings: [...toppings]
        .sort((a, b) => a.place_id - b.place_id || a.topping_name.localeCompare(b.topping_name))
        .map((topping) => ({
          ...topping,
          place_name: places.find((place) => place.place_id === topping.place_id)?.place_name || '-',
        })),
    });
  });

  admin.post('/toppings', (req, res) => {
    const placeId = Number(req.body?.place_id);
    const toppingName = String(req.body?.topping_name || '').trim();
    const price = Number(req.body?.price);
    const isPrasmanan = placeCategories.some(
      (relation) =>
        relation.place_id === placeId &&
        categories.some(
          (category) =>
            category.category_id === relation.category_id &&
            category.category_name === 'Seblak Prasmanan'
        )
    );

    if (!Number.isInteger(placeId) || !isPrasmanan || !toppingName || toppingName.length > 100 ||
        !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Tempat prasmanan, nama topping, dan harga valid wajib diisi.' });
      return;
    }
    if (toppings.some((topping) => topping.place_id === placeId &&
        topping.topping_name.toLowerCase() === toppingName.toLowerCase())) {
      res.status(409).json({ message: 'Topping dengan nama tersebut sudah ada untuk tempat ini.' });
      return;
    }

    const topping: ToppingRecord = {
      topping_id: nextIds.topping++,
      place_id: placeId,
      topping_name: toppingName,
      price,
    };
    toppings.push(topping);
    res.status(201).json({ topping_id: topping.topping_id, message: 'Topping berhasil ditambahkan.' });
  });

  admin.put('/toppings/:id', (req, res) => {
    const toppingId = Number(req.params.id);
    const index = toppings.findIndex((topping) => topping.topping_id === toppingId);
    const placeId = Number(req.body?.place_id);
    const toppingName = String(req.body?.topping_name || '').trim();
    const price = Number(req.body?.price);
    const isPrasmanan = placeCategories.some(
      (relation) =>
        relation.place_id === placeId &&
        categories.some(
          (category) =>
            category.category_id === relation.category_id &&
            category.category_name === 'Seblak Prasmanan'
        )
    );

    if (index < 0 || !Number.isInteger(placeId) || !isPrasmanan || !toppingName ||
        toppingName.length > 100 || !Number.isFinite(price) || price < 0) {
      res.status(400).json({ message: 'Data topping tidak valid.' });
      return;
    }
    if (toppings.some((topping) => topping.topping_id !== toppingId &&
        topping.place_id === placeId &&
        topping.topping_name.toLowerCase() === toppingName.toLowerCase())) {
      res.status(409).json({ message: 'Topping dengan nama tersebut sudah ada untuk tempat ini.' });
      return;
    }

    toppings[index] = { topping_id: toppingId, place_id: placeId, topping_name: toppingName, price };
    res.json({ message: 'Topping berhasil diperbarui.' });
  });

  admin.delete('/toppings/:id', (req, res) => {
    const toppingId = Number(req.params.id);
    const index = toppings.findIndex((topping) => topping.topping_id === toppingId);
    if (index < 0) {
      res.status(404).json({ message: 'Topping tidak ditemukan.' });
      return;
    }
    toppings.splice(index, 1);
    res.json({ message: 'Topping berhasil dihapus.' });
  });

  admin.get('/reviews', (_req, res) => {
    res.json({
      reviews: [...reviews]
        .sort((a, b) => b.review_id - a.review_id)
        .map((r) => {
          const u = users.find((us) => us.user_id === r.user_id);
          const p = places.find((pl) => pl.place_id === r.place_id);
          return {
            ...r,
            full_name: u?.full_name || '-',
            phone_number: u?.phone_number || '-',
            place_name: p?.place_name || '-',
          };
        }),
    });
  });

  admin.put('/reviews/:id', (req, res) => {
    const reviewId = Number(req.params.id);
    const rating = Number(req.body?.rating);
    const review = req.body?.review ? String(req.body.review).trim() : null;
    const idx = reviews.findIndex((r) => r.review_id === reviewId);
    if (idx < 0 || !Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating harus 1 sampai 5.' });
      return;
    }
    reviews[idx] = { ...reviews[idx], rating, review };
    res.json({ message: 'Ulasan diperbarui.' });
  });

  admin.delete('/reviews/:id', (req, res) => {
    const reviewId = Number(req.params.id);
    const idx = reviews.findIndex((r) => r.review_id === reviewId);
    if (idx >= 0) reviews.splice(idx, 1);
    res.json({ message: 'Ulasan dihapus.' });
  });

  admin.get('/users', (_req, res) => {
    res.json({
      users: [...users]
        .sort((a, b) => b.user_id - a.user_id)
        .map(({ password: _p, ...safe }) => safe),
    });
  });

  admin.post('/users', async (req, res) => {
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const password = String(req.body?.password || '');
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    if (!fullName || !isValidPhoneNumber(rawPhone) || !isValidOptionalEmail(rawEmail) || password.length < 6) {
      res.status(400).json({ message: 'Data pengguna tidak valid.' });
      return;
    }
    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;
    if (users.some((u) => u.phone_number === phone || (email && u.email === email))) {
      res.status(409).json({ message: 'Nomor HP atau email sudah terdaftar.' });
      return;
    }
    const hash = await bcrypt.hash(password, 10);
    const user: UserRecord = {
      user_id: nextIds.user++,
      full_name: fullName,
      phone_number: phone,
      email,
      password: hash,
      role,
      created_at: new Date().toISOString(),
    };
    users.push(user);
    res.status(201).json({ user_id: user.user_id, message: 'Pengguna berhasil ditambahkan.' });
  });

  admin.put('/users/:id', async (req, res) => {
    const userId = Number(req.params.id);
    const idx = users.findIndex((u) => u.user_id === userId);
    if (idx < 0) {
      res.status(404).json({ message: 'Pengguna tidak ditemukan.' });
      return;
    }
    const fullName = String(req.body?.full_name || '').trim();
    const rawPhone = String(req.body?.phone_number || '').trim();
    const rawEmail = req.body?.email ? String(req.body.email).trim() : '';
    const role = req.body?.role === 'admin' ? 'admin' : 'user';
    const newPassword = req.body?.password ? String(req.body.password) : '';

    if (!fullName || !isValidPhoneNumber(rawPhone) || !isValidOptionalEmail(rawEmail)) {
      res.status(400).json({ message: 'Nama, nomor HP, atau email tidak valid.' });
      return;
    }
    const phone = normalizePhoneNumber(rawPhone);
    const email = rawEmail.length > 0 ? rawEmail.toLowerCase() : null;
    if (users.some((u) => u.user_id !== userId && (u.phone_number === phone || (email && u.email === email)))) {
      res.status(409).json({ message: 'Nomor HP atau email sudah digunakan pengguna lain.' });
      return;
    }
    let password = users[idx].password;
    if (newPassword.length > 0) {
      if (newPassword.length < 6) {
        res.status(400).json({ message: 'Password baru minimal 6 karakter.' });
        return;
      }
      password = await bcrypt.hash(newPassword, 10);
    }
    users[idx] = { ...users[idx], full_name: fullName, phone_number: phone, email, role, password };
    res.json({ message: 'Data pengguna diperbarui.' });
  });

  admin.delete('/users/:id', (req: AuthenticatedRequest, res) => {
    const userId = Number(req.params.id);
    if (req.user!.user_id === userId) {
      res.status(400).json({ message: 'Tidak dapat menghapus akun admin yang sedang digunakan.' });
      return;
    }
    const idx = users.findIndex((u) => u.user_id === userId);
    if (idx >= 0) users.splice(idx, 1);
    res.json({ message: 'Pengguna dihapus.' });
  });

  api.use('/admin', admin);
  return api;
}
