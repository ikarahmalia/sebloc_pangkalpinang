-- ============================================================================
-- SELBOC — Audit & Safe ALTER TABLE Migration Script for MySQL 8.4.3
-- Database: sebloc
-- Tujuan:
--   1. Menjaga keutuhan 7 tabel utama (users, seblak_places, seblak_categories,
--      place_categories, seblak_menus, place_reviews, favorites) tanpa DROP TABLE.
--   2. Menambahkan kolom phone_number (unik, wajib) pada tabel users.
--   3. Mengubah kolom email pada tabel users menjadi opsional (NULL).
--   4. Menambahkan CHECK constraint rating (1-5) pada place_reviews dan
--      validasi harga (>= 0) pada seblak_menus.
--   5. Memastikan format koordinat SRID 4326 di MySQL 8.4.3 konsisten:
--      POINT(latitude longitude) pada ST_GeomFromText('POINT(lat lng)', 4326).
-- ============================================================================

USE `sebloc`;

-- ----------------------------------------------------------------------------
-- 1. SAFE ALTER TABLE `users`: Tambah `phone_number` unik + jadikan `email` NULL
-- ----------------------------------------------------------------------------
-- Langkah 1a: Tambahkan kolom phone_number sebagai NULL terlebih dahulu agar aman
-- jika tabel users sudah berisi data lama.
SET @col_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND COLUMN_NAME = 'phone_number'
);

SET @sql_add_phone := IF(
  @col_exists = 0,
  'ALTER TABLE `users` ADD COLUMN `phone_number` VARCHAR(20) NULL AFTER `full_name`',
  'SELECT "Kolom phone_number sudah ada" AS info'
);
PREPARE stmt FROM @sql_add_phone;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- Langkah 1b: Backfill baris user lama yang belum punya phone_number (jika ada)
UPDATE `users`
SET `phone_number` = CONCAT('080000', LPAD(`user_id`, 6, '0'))
WHERE `phone_number` IS NULL OR TRIM(`phone_number`) = '';

-- Langkah 1c: Ubah phone_number menjadi NOT NULL dan ubah email menjadi opsional (NULL)
-- Catatan: Di MySQL 8.4.3, UNIQUE KEY pada `email` tetap aman saat `email` bernilai NULL
-- karena MySQL mengizinkan banyak nilai NULL namun tetap menjaga keunikan email yang terisi.
ALTER TABLE `users`
  MODIFY COLUMN `phone_number` VARCHAR(20) NOT NULL,
  MODIFY COLUMN `email` VARCHAR(100) NULL DEFAULT NULL;

-- Langkah 1d: Tambahkan UNIQUE KEY pada phone_number jika belum ada
SET @uq_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'users'
    AND INDEX_NAME = 'uq_users_phone_number'
);

SET @sql_add_uq := IF(
  @uq_exists = 0,
  'ALTER TABLE `users` ADD UNIQUE KEY `uq_users_phone_number` (`phone_number`)',
  'SELECT "Index uq_users_phone_number sudah ada" AS info'
);
PREPARE stmt FROM @sql_add_uq;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 2. SAFE CHECK CONSTRAINTS: Validasi Rating (1-5) & Harga Menu (>= 0)
-- ----------------------------------------------------------------------------
SET @chk_rating_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'place_reviews'
    AND CONSTRAINT_NAME = 'chk_place_reviews_rating'
);

SET @sql_chk_rating := IF(
  @chk_rating_exists = 0,
  'ALTER TABLE `place_reviews` ADD CONSTRAINT `chk_place_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5)',
  'SELECT "Constraint chk_place_reviews_rating sudah ada" AS info'
);
PREPARE stmt FROM @sql_chk_rating;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

SET @chk_price_exists := (
  SELECT COUNT(*)
  FROM INFORMATION_SCHEMA.TABLE_CONSTRAINTS
  WHERE TABLE_SCHEMA = DATABASE()
    AND TABLE_NAME = 'seblak_menus'
    AND CONSTRAINT_NAME = 'chk_seblak_menus_price'
);

SET @sql_chk_price := IF(
  @chk_price_exists = 0,
  'ALTER TABLE `seblak_menus` ADD CONSTRAINT `chk_seblak_menus_price` CHECK (`price` >= 0)',
  'SELECT "Constraint chk_seblak_menus_price sudah ada" AS info'
);
PREPARE stmt FROM @sql_chk_price;
EXECUTE stmt;
DEALLOCATE PREPARE stmt;

-- ----------------------------------------------------------------------------
-- 3. VERIFIKASI GEOSPASIAL MYSQL 8.4.3 (SRID 4326) & SPATIAL INDEX
-- ----------------------------------------------------------------------------
-- Pastikan kolom `location` pada `seblak_places` bertipe `POINT NOT NULL SRID 4326`
-- dan memiliki `SPATIAL KEY idx_location (location)`.
--
-- PENTING (Urutan Koordinat SRID 4326 di MySQL 8.4.3):
--   Di MySQL 8.4.3, EPSG:4326 menggunakan axis order (Latitude, Longitude):
--   - Insert/Update : ST_GeomFromText('POINT(-2.1264 106.1038)', 4326)
--   - Baca Lat/Lng  : ST_Latitude(location) AS latitude, ST_Longitude(location) AS longitude
--   - Hitung Jarak  : ST_Distance_Sphere(location, ST_GeomFromText('POINT(-2.1291 106.1138)', 4326))
--
-- Query verifikasi struktur:
SHOW INDEX FROM `seblak_places`;
DESCRIBE `users`;
