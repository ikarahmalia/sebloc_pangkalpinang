# SELBOC — Sistem Informasi Geospasial & Direktori Kuliner Seblak Kota Pangkalpinang

Rencana implementasi aplikasi web full-stack **SELBOC** dengan arsitektur terpisah antara front-end (`React + Tailwind CSS + Leaflet.js`) dan back-end (`Node.js + Express.js + MySQL 8.4.3`) beserta audit skema geospasial `POINT SRID 4326`, sistem autentikasi berbasis nomor HP (`JWT + bcrypt`), rekomendasi jarak terdekat (`ST_Distance_Sphere`), dan dashboard manajemen admin penuh.

## User Review & Critical Decisions

> [!IMPORTANT]
> Keputusan desain dan arsitektur berikut telah dikonfirmasi melalui klarifikasi dan akan menjadi acuan utama pembangunan:

- **Tata Letak Utama Desktop**: Layar terbagi (*split-screen*) dengan panel pencarian, filter, rekomendasi terdekat, dan daftar kartu usaha di sisi kiri, serta peta interaktif Leaflet & OpenStreetMap di sisi kanan.
- **Mekanisme Autentikasi**: Login utama menggunakan **Nomor HP** (unik, wajib) + password dengan enkripsi `bcrypt` dan **JWT Bearer Token** (disimpan aman di memori aplikasi dengan dukungan sesi cookie `HttpOnly` untuk menjaga login saat *refresh* tanpa mengekspos token di `localStorage`).
- **Koordinat Data Awal (16 UMKM Seblak)**: Menggunakan estimasi koordinat akurat per jalan dan kelurahan di Kota Pangkalpinang (Kec. Gerunggang, Taman Sari, Rangkui, Bukitintan, dan Gabek) dengan tipe geospasial `POINT SRID 4326` yang dapat diedit admin langsung melalui klik peta.
- **Kompatibilitas Preview & Eksekusi Lokal Terpisah**: Folder `frontend` dan `backend` dibangun sebagai dua proyek terpisah untuk dijalankan dengan dua perintah terminal berbeda di VS Code + Laragon (MySQL 8.4.3), sementara lingkungan preview langsung juga terhubung penuh agar aplikasi dapat langsung diuji secara interaktif.

---

## 1. Overview & Core Concept

- **What It Does**: Memetakan persebaran 16+ UMKM seblak di Kota Pangkalpinang pada peta digital interaktif OpenStreetMap, menyediakan pencarian nama/menu, filter kategori, tingkat kepedasan, radius jarak, kalkulasi jarak terdekat secara real-time dari lokasi pengguna, detail menu & ulasan, daftar favorit, serta panel CRUD admin terintegrasi.
- **Target Audience / Persona**: Masyarakat umum, mahasiswa, dan anak muda di Kota Pangkalpinang yang mencari tempat seblak sesuai selera dan jarak terdekat, serta pengelola/admin direktori UMKM kuliner lokal.
- **Key Value**: Menggantikan pencarian informasi kuliner yang tersebar di berbagai platform menjadi satu pusat informasi geospasial yang akurat secara spasial (`SRID 4326`) sekaligus membantu eksposur UMKM seblak lokal.

---

## 2. User Experience & Visual Design

### Key User Flows

1. **Eksplorasi Peta & Daftar (*Split-Screen*)**:
   - Pengguna langsung melihat header navigasi bersih (`SELBOC`, menu navigasi ringkas, tombol `Masuk` / profil), bilah kontrol pencarian & filter, daftar tempat seblak di panel kiri, serta peta Leaflet Kota Pangkalpinang di panel kanan dengan penanda (*marker*) kustom dan cluster/highlight lokasi terpilih.
2. **Penentuan Lokasi & Rekomendasi Terdekat**:
   - Pengguna dapat menekan **"Gunakan Lokasi Saya"** (Browser Geolocation API), memilih titik acuan cepat di Pangkalpinang (misalnya Taman Merdeka, area kampus, pusat kota), atau mengklik/menggeser pin lokasi pengguna langsung di peta Leaflet.
   - Sistem menghitung jarak dengan `ST_Distance_Sphere`, menyorot bagian **"Rekomendasi Terdekat Untukmu"**, menampilkan badge **"Terdekat"** pada lokasi paling dekat, menyaring berdasarkan radius (`1 km`, `3 km`, `5 km`, `Semua`), dan menggambar garis penghubung (*polyline*) antara titik pengguna dan tempat seblak terpilih di peta.
3. **Filter Kategori, Kepedasan & Detail Usaha**:
   - Pengguna menyaring daftar dan pin peta secara simultan berdasarkan kategori (`Seblak Kuah`, `Seblak Kering`, `Seblak Prasmanan`, `Seblak Seafood`, `Seblak Pedas`, `Seblak Original`), tingkat kepedasan (`spicy_level`), dan kata kunci menu/nama usaha.
   - Mengklik kartu atau marker membuka panel detail berisi alamat, jam operasional, tombol telepon/WhatsApp langsung, daftar menu beserta harga dan level pedas, tombol Simpan Favorit, serta form rating `1–5` dan ulasan.
4. **Registrasi & Login Nomor HP**:
   - Form login menerima Nomor HP + Password; form registrasi mewajibkan Nama Lengkap, Nomor HP (unik), dan Password, dengan Email bersifat opsional.
5. **Dashboard Admin (`role = 'admin'`)**:
   - Halaman khusus admin dengan ringkasan statistik (total usaha, menu, kategori, ulasan, pengguna) dan tab CRUD lengkap (*Tambah, Lihat, Edit, Hapus*) untuk seluruh entitas: Usaha Seblak (dilengkapi mini-peta Leaflet klik-untuk-koordinat), Relasi Kategori Usaha, Menu Seblak, Kategori, Ulasan, dan Pengguna.

### Visual Identity & Theme

- **Aesthetic Direction**: Direktori kuliner lokal yang hangat, menggugah selera, terstruktur, dan mudah dipindai (*high-scannability culinary atlas*).
- **Color Palette & Mood (Konsep Merah, Oranye, dan Krem)**:
  - **60% Canvas Utama**: Krem lembut (`#FFFBEB`) dan permukaan kartu putih bersih (`#FFFFFF`) / krem hangat (`#FFF7ED`) dengan garis tepi tipis (`#FDE68A` / `#FED7AA`) dan teks utama gelap (`#1F2937`).
  - **30% Permukaan Struktural**: Panel filter, bilah tab, dan tabel data bernuansa krem lembut (`#FEF3C7` / `#FFF7ED`) dengan teks sekunder (`#4B5563` / `#6B7280`).
  - **10% Aksen Utama & Semantik**:
    - Oranye (`#F97316`, hover `#EA580C`) untuk tombol aksi utama, navigasi aktif, dan kontrol filter terpilih.
    - Merah (`#DC2626`) secara terarah untuk badge **"Terdekat"**, indikator level pedas tinggi, ikon favorit aktif, notifikasi error, dan tombol hapus.
- **Typography & Hierarchy**:
  - *Display & Judul*: `Poppins` (SemiBold/Bold, `text-wrap: balance` pada judul utama).
  - *Body & Daftar*: `Plus Jakarta Sans` (14px–16px, line-height 1.5–1.6) untuk keterbacaan tinggi pada alamat dan deskripsi.
  - *Angka & Metrik*: `JetBrains Mono` / `tabular-nums` untuk harga (`Rp`), jarak (`m` / `km`), rating, dan koordinat lintang/bujur agar kolom dan daftar sejajar rapi.
- **Component Styling & Layout**:
  - Top bar 3-zona satu baris (`SELBOC` — tautan navigasi ringkas — 1 tombol aksi utama).
  - Metadata kartu menggunakan teks bersih dengan pemisah tipografis (`·`), elevasi tunggal dengan border halus (tanpa kartu bersarang atau garis tepi kiri tebal), serta tombol satu baris (`whitespace-nowrap shrink-0`).
- **Interactive Feedback & Motion**:
  - Transisi ringan ($\le 200\text{ms}$) pada hover kartu, sinkronisasi *highlight* antara kartu kiri dan marker peta, *skeleton loading* saat memuat data API, *empty state* informatif saat filter kosong, dan toast notifikasi aksi CRUD.

---

## 3. Key Product Decisions & Trade-Offs

- **Pemisahan Proyek `frontend` dan `backend` + Dukungan Preview**:
  - *Chosen Approach*: Membangun dua paket terpisah penuh (`backend` Express + MySQL 8.4.3 dan `frontend` React + Vite + Leaflet) untuk dijalankan di dua terminal pada Laragon/VS Code, sekaligus menyediakan adapter server pada lingkungan preview agar pengujian antarmuka berjalan mulus sebelum database lokal dihubungkan.
  - *Why*: Memenuhi kebutuhan tugas/proyek kuliah yang mengharuskan dua aplikasi terpisah sekaligus memastikan preview langsung di browser tidak macet.
  - *Alternatives Considered*: Monolith tunggal saja — ditolak karena pengguna secara eksplisit meminta dua folder dan dua perintah terminal terpisah.

- **Standarisasi Axis Koordinat MySQL 8.4.3 `SRID 4326`**:
  - *Chosen Approach*: Audit menemukan potensi ketidaksesuaian urutan koordinat pada `POINT SRID 4326` di MySQL 8.4.3. Semua query `INSERT`, `UPDATE`, dan `ST_Distance_Sphere` menggunakan `ST_GeomFromText('POINT(lat lon)', 4326)` secara konsisten serta mengekstrak koordinat dengan `ST_Latitude(location)` dan `ST_Longitude(location)`.
  - *Why*: Di MySQL 8.4.3 dengan `SRID 4326` (EPSG:4326), urutan sumbu baku adalah `(latitude, longitude)`. Jika koordinat terbalik `(lon, lat)`, validasi SRID MySQL akan menolak nilai lintang > 90 atau menghitung jarak yang keliru.

- **Migrasi Kolom `users.phone_number` dan `users.email` yang Aman**:
  - *Chosen Approach*: Menggunakan skrip `ALTER TABLE` bertahap tanpa menghapus tabel yang sudah ada: menambahkan kolom `phone_number VARCHAR(20)` dengan indeks `UNIQUE`, mengubah `email` menjadi `VARCHAR(100) NULL DEFAULT NULL` (tetap mempertahankan `UNIQUE` karena MySQL mengizinkan banyak nilai `NULL`), dan menambahkan `CHECK (rating BETWEEN 1 AND 5)` pada `place_reviews`.
  - *Why*: Menjaga kompatibilitas penuh dengan 7 tabel pada `sebloc.sql` asli tanpa risiko kehilangan struktur relasi `FOREIGN KEY`.

---

## 4. Technical Architecture & Data Strategy

### Architecture & Component Diagram

```
┌─────────────────────────────────────────────────────────────────────────┐
│                   FRONTEND (React + Tailwind + Leaflet)                 │
│                                                                         │
│  ┌──────────────────────┐   ┌────────────────────────────────────────┐  │
│  │ Top Bar Navigation   │   │ Auth Context (JWT Bearer in Memory)    │  │
│  └──────────┬───────────┘   └───────────────────┬────────────────────┘  │
│             │                                   │                       │
│  ┌──────────▼───────────────────────────────────▼────────────────────┐  │
│  │               View Router (Explore / Favorites / Admin)           │  │
│  └──┬─────────────────────────────┬───────────────────────────────┬──┘  │
│     │                             │                               │     │
│  ┌──▼───────────────────┐  ┌──────▼──────────────────┐  ┌─────────▼──┐  │
│  │ Left Directory Panel │  │ Right Leaflet Map       │  │ Admin CRUD │  │
│  │ - Search & Filter    │◄─┼─► - 16+ Seblak Markers  │  │ - Places   │  │
│  │ - Nearest Highlights │  │ - User Location Pin     │  │ - Menus    │  │
│  │ - Place Cards &      │  │ - Radius Circle & Line  │  │ - Cat/User │  │
│  │   Detail Drawer      │  │ - Click-to-Pick Coords  │  │ - Reviews  │  │
│  └──────────┬───────────┘  └─────────────────────────┘  └─────────┬──┘  │
└─────────────┼─────────────────────────────────────────────────────┼─────┘
              │ REST API (JSON + Authorization: Bearer JWT)         │
┌─────────────▼─────────────────────────────────────────────────────▼─────┐
│                   BACKEND (Node.js + Express.js API)                    │
│                                                                         │
│  ┌───────────────┐  ┌────────────────────┐  ┌────────────────────────┐  │
│  │ Auth & RBAC   │  │ Geospatial & Query │  │ Admin CRUD Controllers │  │
│  │ (bcrypt+JWT)  │  │ (ST_Distance_Sphere│  │ (Parameterized SQL +   │  │
│  │               │  │  & Radius Filter)  │  │  Input Validation)     │  │
│  └───────┬───────┘  └─────────┬──────────┘  └───────────┬────────────┘  │
└──────────┼────────────────────┼─────────────────────────┼───────────────┘
           │                    │ mysql2 Pool             │
┌──────────▼────────────────────▼─────────────────────────▼───────────────┐
│                    DATABASE MySQL 8.4.3 (`sebloc`)                      │
│  users · seblak_places (POINT SRID 4326 + SPATIAL KEY) · seblak_menus   │
│  seblak_categories · place_categories · place_reviews · favorites       │
└─────────────────────────────────────────────────────────────────────────┘
```

### Data Model & Audit Skema MySQL `sebloc`

7 tabel utama dipertahankan sesuai skema asli dengan penyempurnaan aman berikut:

1. **`users`**: `user_id` (PK), `full_name`, `phone_number` (`VARCHAR(20) NOT NULL UNIQUE`), `email` (`VARCHAR(100) NULL UNIQUE`), `password` (`bcrypt`), `role` (`admin` / `user`), `created_at`.
2. **`seblak_places`**: `place_id` (PK), `place_name`, `address`, `phone_number`, `opening_hours`, `description`, `location` (`POINT NOT NULL SRID 4326`, `SPATIAL KEY idx_location`), `created_at`, `updated_at`.
3. **`seblak_categories`**: `category_id` (PK), `category_name` (`UNIQUE`) — 6 kategori awal.
4. **`place_categories`**: `id` (PK), `place_id` (FK), `category_id` (FK), `UNIQUE(place_id, category_id)`.
5. **`seblak_menus`**: `menu_id` (PK), `place_id` (FK), `menu_name`, `price` (`DECIMAL(12,2)`), `spicy_level`, `description`.
6. **`place_reviews`**: `review_id` (PK), `user_id` (FK), `place_id` (FK), `rating` (`TINYINT NOT NULL`, `CHECK (rating BETWEEN 1 AND 5)`), `review`, `created_at`.
7. **`favorites`**: `favorite_id` (PK), `user_id` (FK), `place_id` (FK), `UNIQUE(user_id, place_id)`, `created_at`.

### Safeguards & Security Architecture

- Seluruh query MySQL menggunakan *prepared statements* berparameter (`?`) melalui `mysql2/promise` untuk mencegah injeksi SQL.
- Password di-hash menggunakan `bcryptjs` di server; rahasia penandatanganan JWT dan kredensial database disimpan hanya di `process.env` server (dengan template `.env.example`), tidak pernah di ekspos ke bundle front-end.
- Setiap endpoint privat (`/api/favorites`, `/api/reviews`, dan seluruh `/api/admin/*`) memverifikasi token JWT serta kepemilikan sumber daya atau peran `admin` di sisi server.

### Interactive Component & State Mapping

- **Filter & Pencarian Terpadu**: Perubahan kata kunci, kategori, tingkat kepedasan, atau radius jarak memicu panggilan `GET /api/places` dengan parameter query `lat`, `lng`, `radius`, `categoryId`, `spicyLevel`, `q`, dan `sort` untuk mengembalikan daftar terurut lengkap dengan `distance_meters` dari `ST_Distance_Sphere`.
- **Interaksi Peta ↔ Daftar**: Mengklik kartu tempat di panel kiri memusatkan peta Leaflet ke koordinat `location`, membuka popup marker, menggambar garis penghubung dari pin pengguna, dan membuka laci detail usaha; sebaliknya mengklik marker di peta menyorot kartu yang sesuai.
- **Lokasi Pengguna Interaktif**: Tombol "Gunakan Lokasi Saya" memanggil `navigator.geolocation.getCurrentPosition`; mengklik atau menggeser pin biru pengguna di peta langsung memperbarui `userLocation` dan menghitung ulang jarak seluruh tempat.
- **Aksi User Login**: Toggle favorit (`POST/DELETE /api/favorites/:placeId`) dan pengiriman ulasan (`POST /api/places/:id/reviews`) langsung memperbarui status kartu, rating rata-rata, dan daftar ulasan secara optimis serta tervalidasi server.
- **Dashboard Admin**: Setiap tab CRUD membuka form tambah/ubah tervalidasi (khusus `seblak_places` dilengkapi peta Leaflet interaktif untuk klik koordinat `latitude`/`longitude`) serta konfirmasi hapus yang langsung menyegarkan ringkasan statistik dan tabel data.
