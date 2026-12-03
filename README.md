# SELBOC — Sistem Informasi Geospasial & Direktori Kuliner Seblak Kota Pangkalpinang

Aplikasi web **SELBOC** memetakan persebaran usaha seblak di Kota Pangkalpinang berbasis peta interaktif **Leaflet.js + OpenStreetMap**, database geospasial **MySQL 8.4.3 (`POINT SRID 4326`)**, **Express.js REST API**, dan **React.js + Tailwind CSS**.

---

## Struktur Proyek Terpisah (Dual Terminal)

- `backend/` — REST API Node.js + Express.js + TypeScript + MySQL 8.4.3 (`mysql2`), autentikasi Nomor HP (`bcryptjs` + `JWT`), query geospasial `ST_Distance_Sphere`, dan endpoint CRUD Admin.
- `frontend/` — Antarmuka React.js + Vite + Tailwind CSS + Leaflet.js + `lucide-react` (tata letak split-screen daftar kiri & peta kanan, rekomendasi terdekat, detail usaha, ulasan, favorit, dan dashboard admin).
- `backend/sql/` — Skrip audit, seeder, migrasi topping prasmanan (`03_add_prasmanan_toppings.sql`), dan dump lengkap siap impor (`sebloc_complete.sql`).

---

## Hasil Audit Skema Database `sebloc` (MySQL 8.4.3)

1. **8 Tabel Utama**: `users`, `seblak_places`, `seblak_categories`, `place_categories`, `seblak_menus`, `seblak_toppings`, `place_reviews`, dan `favorites` memiliki `PRIMARY KEY`; tabel relasional menggunakan `FOREIGN KEY` cascade, dan kunci unik mencegah duplikasi data.
2. **Perbaikan Tabel `users`**:
   - Menambahkan kolom `phone_number VARCHAR(20) NOT NULL` dengan `UNIQUE KEY uq_users_phone_number` sebagai identitas login utama.
   - Mengubah kolom `email` menjadi `VARCHAR(100) NULL DEFAULT NULL` (opsional saat registrasi).
3. **Validasi Rating & Harga**: Menambahkan `CHECK (rating BETWEEN 1 AND 5)` pada `place_reviews` dan `CHECK (price >= 0)` pada `seblak_menus` serta `seblak_toppings`.
4. **Topping Prasmanan**: Setiap tempat berkategori `Seblak Prasmanan` memiliki daftar topping dan harga tersendiri yang dapat dikelola admin. Dumpling dan Sosis masing-masing Rp3.000; 39 topping tambahan masing-masing Rp2.000.
5. **Urutan Koordinat `POINT SRID 4326` di MySQL 8.4.3**:
   - Di MySQL 8.4.3, `SRID 4326` menggunakan axis order `(latitude, longitude)`.
   - Penyimpanan selalu memakai `ST_GeomFromText('POINT(-2.1264 106.1038)', 4326)`.
   - Pembacaan selalu memakai `ST_Latitude(location)` dan `ST_Longitude(location)`.
   - Penghitungan jarak terdekat memakai `ST_Distance_Sphere(location, ST_GeomFromText('POINT(userLat userLng)', 4326))` yang memanfaatkan `SPATIAL KEY idx_location`.

---

## Panduan Menjalankan di Laragon, phpMyAdmin, dan Visual Studio Code

### 1. Persiapan Database di Laragon & phpMyAdmin
1. Buka **Laragon**, klik **Start All** (pastikan service **MySQL 8.4.3** berjalan pada port `3306`).
2. Klik tombol **Database** (atau buka `http://localhost/phpmyadmin`).
3. **Opsi A (Database baru)**: Buat/pilih tab **Import**, lalu pilih file `backend/sql/sebloc_complete.sql` dan klik **Go/Import**.
4. **Opsi B (Database `sebloc` lama sudah ada)**: Pilih database `sebloc`, jalankan tab **SQL** / **Import** untuk `backend/sql/01_alter_sebloc_safe.sql` dan `backend/sql/02_seed_sebloc.sql`. Untuk menyiapkan topping prasmanan, jalankan `backend/sql/03_add_prasmanan_toppings.sql`, lalu `backend/sql/04_seed_prasmanan_toppings.sql`.

### 2. Menjalankan Back-end (Terminal 1 di Visual Studio Code)
```bash
cd backend
cp .env.example .env
# Sesuaikan konfigurasi MySQL di .env jika menggunakan password root
npm install
npm run dev
```
Server REST API berjalan di `http://localhost:5000`.

### 3. Menjalankan Front-end (Terminal 2 di Visual Studio Code)
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```
Buka browser pada `http://localhost:5173`. Vite proxy otomatis meneruskan `/api/*` ke `http://localhost:5000`.

---

## Akun Login Default (Seeder)

- **Admin**: No. HP `081271000001` · Password `AdminSelboc2026!`
- **Pengguna**: No. HP `081271000002` · Password `UserSelboc2026!`
