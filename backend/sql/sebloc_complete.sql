-- ============================================================================
-- SELBOC — Complete Importable Database Dump (MySQL 8.4.3)
-- Siap diimpor langsung melalui phpMyAdmin di Laragon.
-- Berisi: Skema 8 tabel teraudit (phone_number unik, email opsional NULL,
--         CHECK rating 1-5, POINT SRID 4326 + SPATIAL KEY) + Data Seeder.
-- ============================================================================

CREATE DATABASE IF NOT EXISTS `sebloc`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_0900_ai_ci;

USE `sebloc`;

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";

-- 1. Tabel `users`
CREATE TABLE IF NOT EXISTS `users` (
  `user_id` int NOT NULL AUTO_INCREMENT,
  `full_name` varchar(100) NOT NULL,
  `phone_number` varchar(20) NOT NULL,
  `email` varchar(100) NULL DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `role` enum('admin','user') DEFAULT 'user',
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`user_id`),
  UNIQUE KEY `uq_users_phone_number` (`phone_number`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 2. Tabel `seblak_places`
CREATE TABLE IF NOT EXISTS `seblak_places` (
  `place_id` int NOT NULL AUTO_INCREMENT,
  `place_name` varchar(150) NOT NULL,
  `address` text NOT NULL,
  `phone_number` varchar(20) DEFAULT NULL,
  `opening_hours` varchar(100) DEFAULT NULL,
  `description` text,
  `location` point NOT NULL SRID 4326,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`place_id`),
  SPATIAL KEY `idx_location` (`location`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 3. Tabel `seblak_categories`
CREATE TABLE IF NOT EXISTS `seblak_categories` (
  `category_id` int NOT NULL AUTO_INCREMENT,
  `category_name` varchar(100) NOT NULL,
  PRIMARY KEY (`category_id`),
  UNIQUE KEY `category_name` (`category_name`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 4. Tabel `place_categories`
CREATE TABLE IF NOT EXISTS `place_categories` (
  `id` int NOT NULL AUTO_INCREMENT,
  `place_id` int NOT NULL,
  `category_id` int NOT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `place_id` (`place_id`,`category_id`),
  KEY `fk_category` (`category_id`),
  CONSTRAINT `fk_place` FOREIGN KEY (`place_id`) REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_category` FOREIGN KEY (`category_id`) REFERENCES `seblak_categories` (`category_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 5. Tabel `seblak_menus`
CREATE TABLE IF NOT EXISTS `seblak_menus` (
  `menu_id` int NOT NULL AUTO_INCREMENT,
  `place_id` int NOT NULL,
  `menu_name` varchar(150) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  `spicy_level` varchar(50) DEFAULT NULL,
  `description` text,
  PRIMARY KEY (`menu_id`),
  KEY `fk_menus_places` (`place_id`),
  CONSTRAINT `chk_seblak_menus_price` CHECK (`price` >= 0),
  CONSTRAINT `fk_menus_places` FOREIGN KEY (`place_id`) REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 6. Tabel `seblak_toppings`
CREATE TABLE IF NOT EXISTS `seblak_toppings` (
  `topping_id` int NOT NULL AUTO_INCREMENT,
  `place_id` int NOT NULL,
  `topping_name` varchar(100) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  PRIMARY KEY (`topping_id`),
  UNIQUE KEY `uq_seblak_toppings_place_name` (`place_id`, `topping_name`),
  KEY `idx_seblak_toppings_place` (`place_id`),
  CONSTRAINT `chk_seblak_toppings_price` CHECK (`price` >= 0),
  CONSTRAINT `fk_seblak_toppings_place` FOREIGN KEY (`place_id`) REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. Tabel `place_reviews`
CREATE TABLE IF NOT EXISTS `place_reviews` (
  `review_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `place_id` int NOT NULL,
  `rating` tinyint NOT NULL,
  `review` text,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`review_id`),
  KEY `fk_reviews_users` (`user_id`),
  KEY `fk_reviews_places` (`place_id`),
  CONSTRAINT `chk_place_reviews_rating` CHECK (`rating` BETWEEN 1 AND 5),
  CONSTRAINT `fk_reviews_places` FOREIGN KEY (`place_id`) REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_reviews_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- 7. Tabel `favorites`
CREATE TABLE IF NOT EXISTS `favorites` (
  `favorite_id` int NOT NULL AUTO_INCREMENT,
  `user_id` int NOT NULL,
  `place_id` int NOT NULL,
  `created_at` timestamp NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`favorite_id`),
  UNIQUE KEY `unique_user_place` (`user_id`,`place_id`),
  KEY `fk_favorites_places` (`place_id`),
  CONSTRAINT `fk_favorites_places` FOREIGN KEY (`place_id`) REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_favorites_users` FOREIGN KEY (`user_id`) REFERENCES `users` (`user_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

-- Seed Data
INSERT INTO `seblak_categories` (`category_id`, `category_name`) VALUES
  (1, 'Seblak Kuah'),
  (2, 'Seblak Kering'),
  (3, 'Seblak Prasmanan'),
  (4, 'Seblak Seafood'),
  (5, 'Seblak Pedas'),
  (6, 'Seblak Original')
ON DUPLICATE KEY UPDATE `category_name` = VALUES(`category_name`);

INSERT INTO `users` (`user_id`, `full_name`, `phone_number`, `email`, `password`, `role`) VALUES
  (1, 'Admin SELBOC Pangkalpinang', '081271000001', 'admin@selboc.pangkalpinang.id', '$2b$10$P8OdM1t6fkZRA//HmOVB/u8sgTwg9dwh/ptZZiuE207aPGkcHyT5a', 'admin'),
  (2, 'Ika Rahmalia (Mahasiswa)', '081271000002', 'mahasiswa@ubb.ac.id', '$2b$10$0J1cEOVDMn7rV29YCQcL6.ni/uJvJR6SZAZ4G7pPzDsKaXiXknM9S', 'user'),
  (3, 'Rizky Pangkalpinang', '085267890123', NULL, '$2b$10$0J1cEOVDMn7rV29YCQcL6.ni/uJvJR6SZAZ4G7pPzDsKaXiXknM9S', 'user')
ON DUPLICATE KEY UPDATE `full_name` = VALUES(`full_name`);

INSERT INTO `seblak_places` (`place_id`, `place_name`, `address`, `phone_number`, `opening_hours`, `description`, `location`) VALUES
  (1,  'Jelas Seblak and drink', 'Jl. Pahlawan 12, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', '081271110001', '10:00 - 22:00 WIB', 'Kedai seblak populer di koridor Jl. Pahlawan 12 dengan kuah kencur gurih dan aneka minuman segar untuk mahasiswa.', ST_GeomFromText('POINT(-2.1264 106.1038)', 4326)),
  (2,  'Aneka seblak rasa maknyus HJ.WARSIH', 'Unnamed Road, Opas Indah, Kec. Taman Sari, Kota Pangkal Pinang', '081271110002', '11:00 - 21:00 WIB', 'Warung seblak rumahan dengan racikan bumbu khas dan porsi melimpah di kawasan Opas Indah.', ST_GeomFromText('POINT(-2.1135 106.1165)', 4326)),
  (3,  'Seblak Umi Baturusa 2', 'Jl. Depati Hamzah, Air Itam, Kec. Bukitintan, Kota Pangkal Pinang', '081271110003', '10:30 - 21:30 WIB', 'Cabang favorit area Air Itam dekat kawasan perkantoran dengan pilihan topping ceker, bakso, dan seafood.', ST_GeomFromText('POINT(-2.1388 106.1542)', 4326)),
  (4,  'STAR seBLAK', 'Jl. Betutu No.21, RT.002 RW001, Selindung Baru, Kec. Gabek, Kota Pangkal Pinang', '081271110004', '11:00 - 22:00 WIB', 'Destinasi seblak malam di wilayah Gabek dengan kuah pedas nendang dan pilihan level cabai bertingkat.', ST_GeomFromText('POINT(-2.0912 106.1118)', 4326)),
  (5,  'Warung Seblak Dan Cilok Yulia', 'Jl. Kampung Melayu, Bukit Sari, Kec. Gerunggang, Kota Pangkal Pinang', '081271110005', '10:00 - 20:30 WIB', 'Perpaduan seblak kuah hangat dan cilok kenyal favorit pelajar sekitar Bukit Sari.', ST_GeomFromText('POINT(-2.1168 106.1062)', 4326)),
  (6,  'SEBLAK PRASMANAN ARINI', 'Jl. Usman Ambon, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', '081271110006', '10:00 - 22:00 WIB', 'Konsep prasmanan bebas pilih puluhan topping dumpling, chikuwa, mie, dan kerupuk sesuai budget.', ST_GeomFromText('POINT(-2.1246 106.1024)', 4326)),
  (7,  'Seblak della', 'Jl. Masjid, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', '081271110007', '11:00 - 21:00 WIB', 'Seblak kuah dan kering dengan cita rasa kencur autentik serta harga ramah kantong.', ST_GeomFromText('POINT(-2.1255 106.1069)', 4326)),
  (8,  'WARUNG SEBLAK TETEH', 'Jl. Moh. Toyib, Pintu Air, Kec. Rangkui, Kota Pangkal Pinang', '081271110008', '10:30 - 21:30 WIB', 'Cita rasa seblak asli Sunda racikan Teteh dengan sambal rawit segar dan kuah gurih.', ST_GeomFromText('POINT(-2.1328 106.1088)', 4326)),
  (9,  'Seblak Maharasa', 'Pintu Air, Kec. Rangkui, Kota Pangkal Pinang', '081271110009', '11:00 - 22:00 WIB', 'Menawarkan varian seblak original hingga ekstra pedas dengan topping tulang rangu dan cuanki.', ST_GeomFromText('POINT(-2.1342 106.1072)', 4326)),
  (10, 'Seblak Yummy Yami Pangkalpinang', 'Jl. Fatmawati, Tua Tunu, Kampak, Kota Pangkal Pinang', '081271110010', '11:00 - 22:00 WIB', 'Spot nongkrong anak muda area Kampak & Tua Tunu dengan sajian seblak seafood dan prasmanan.', ST_GeomFromText('POINT(-2.1065 106.0715)', 4326)),
  (11, 'SEBLAK PARASMANAN Ayuk Mila', 'Jl. Pahlawan 12, Keramat, Kec. Rangkui, Kota Pangkal Pinang', '081271110011', '10:00 - 22:00 WIB', 'Prasmanan seblak lengkap dengan pilihan kuah original, kuah jeletot, dan seblak nyemek.', ST_GeomFromText('POINT(-2.1384 106.0968)', 4326)),
  (12, 'Seblak Asli Bandung Cabang 3', 'Jl. Batin Iso, Keramat, Kec. Rangkui, Kota Pangkal Pinang', '081271110012', '10:00 - 21:30 WIB', 'Resep otentik Bandung dengan kerupuk oren kenyal, makaroni, siomay kering, dan batagor.', ST_GeomFromText('POINT(-2.1415 106.0942)', 4326)),
  (13, 'Hi Shakura', 'Ruko warna putih, Jl. Pahlawan 12 Jl. Gandaria I No.Simpang 4, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', '081271110013', '11:00 - 22:30 WIB', 'Tempat nyaman di ruko putih Simpang 4 Gandaria dengan menu seblak modern, seafood, dan minuman kekinian.', ST_GeomFromText('POINT(-2.1279 106.1018)', 4326)),
  (14, 'Nyablak Seblak pgk', 'Jl. Letkol Saleh Ode, Kacang Pedang, Kec. Gerunggang, Kota Pangkal Pinang', '081271110014', '12:00 - 22:00 WIB', 'Spesialis seblak pedas berlevel dan seblak kering renyah yang digemari pencinta pedas Pangkalpinang.', ST_GeomFromText('POINT(-2.1228 106.1046)', 4326)),
  (15, 'Warung seblak mamah wildan', 'Jl. AIPDA Rebuin, Batin Tikal, Kec. Taman Sari, Kota Pangkal Pinang', '081271110015', '10:00 - 20:30 WIB', 'Warung seblak tengah kota dekat Taman Sari dengan kuah rempah wangi dan harga ekonomis.', ST_GeomFromText('POINT(-2.1186 106.1095)', 4326)),
  (16, 'Esensi Seblak', 'Jl. Balai, Gedung Nasional, Kec. Taman Sari, Kota Pangkal Pinang', '081271110016', '10:30 - 22:00 WIB', 'Seblak kekinian di pusat Kota Pangkalpinang dekat Gedung Nasional dengan pilihan kuah creamy dan pedas.', ST_GeomFromText('POINT(-2.1248 106.1084)', 4326))
ON DUPLICATE KEY UPDATE `place_name` = VALUES(`place_name`);

INSERT IGNORE INTO `place_categories` (`place_id`, `category_id`) VALUES
  (1, 1), (1, 5), (1, 6),
  (2, 1), (2, 6),
  (3, 1), (3, 4), (3, 5),
  (4, 1), (4, 5),
  (5, 1), (5, 6),
  (6, 3), (6, 1), (6, 5),
  (7, 1), (7, 2), (7, 6),
  (8, 1), (8, 5), (8, 6),
  (9, 1), (9, 5),
  (10, 3), (10, 4), (10, 5),
  (11, 3), (11, 1), (11, 5),
  (12, 6), (12, 1), (12, 2),
  (13, 4), (13, 3), (13, 1),
  (14, 5), (14, 2), (14, 1),
  (15, 1), (15, 6),
  (16, 1), (16, 4), (16, 3);

INSERT INTO `seblak_menus` (`menu_id`, `place_id`, `menu_name`, `price`, `spicy_level`, `description`) VALUES
  (1,  1,  'Seblak Komplit Spesial', 16000.00, 'Pedas', 'Kerupuk, makaroni, sosis, bakso, telur, dan ceker empuk.'),
  (2,  1,  'Seblak Ceker Mercon', 18000.00, 'Ekstra Pedas', 'Kuah merah kencur dengan 5 ceker empuk dan cabai rawit ulek.'),
  (3,  1,  'Es Teh Leci / Jeruk Kunci', 6000.00, 'Tidak Pedas', 'Minuman pendamping segar penawar pedas.'),
  (4,  2,  'Seblak Maknyus Original', 12000.00, 'Sedang', 'Racikan khas Hj. Warsih dengan telur orak-arik dan sayuran segar.'),
  (5,  2,  'Seblak Bakso Sosis Kuah', 15000.00, 'Pedas', 'Tambahan irisan bakso sapi dan sosis jumbo.'),
  (6,  3,  'Seblak Umi Seafood Udang', 24000.00, 'Pedas', 'Isian udang segar, cumi, bakso ikan, dan kerupuk basah.'),
  (7,  3,  'Seblak Tulang & Ceker', 17000.00, 'Ekstra Pedas', 'Kuah gurih kaya kaldu dengan tulang dan ceker ayam.'),
  (8,  4,  'Star Seblak Level Max', 18000.00, 'Super Pedas', 'Tantangan level 5 dengan cabai rawit merah pilihan.'),
  (9,  4,  'Star Seblak Mie Kuah', 14000.00, 'Sedang', 'Paduan mie kuning, kerupuk mawar, dan pangsit goreng.'),
  (10, 5,  'Seblak Cilok Kuah Kencur', 13000.00, 'Sedang', 'Kombinasi seblak hangat dengan cilok isi daging khas Yulia.'),
  (11, 5,  'Seblak Original Hemat', 10000.00, 'Tidak Pedas', 'Cocok untuk penyuka rasa gurih tanpa cabai.'),
  (12, 6,  'Paket Prasmanan Hemat (5 Topping)', 15000.00, 'Pedas', 'Pilih bebas 5 topping favorit seperti chikuwa, dumpling, dan odeng.'),
  (13, 6,  'Paket Prasmanan Puas (8 Topping)', 22000.00, 'Ekstra Pedas', 'Bebas ambil 8 topping lengkap dengan mie dan telur.'),
  (14, 7,  'Seblak Kering Kriuk Pedas', 12000.00, 'Pedas', 'Seblak kering renyah dengan taburan bumbu cikruh daun jeruk.'),
  (15, 7,  'Seblak Della Kuah Ori', 13000.00, 'Sedang', 'Kuah hangat gurih dengan isian komplit harian.'),
  (16, 8,  'Seblak Teteh Khas Sunda', 15000.00, 'Pedas', 'Aroma kencur kuat dengan cuanki lidah dan siomay kering.'),
  (17, 8,  'Seblak Teteh Ceker Kuah', 17000.00, 'Ekstra Pedas', 'Kuah pedas mantap dengan ceker lunak.'),
  (18, 9,  'Seblak Maharasa Tulang Rangu', 19000.00, 'Pedas', 'Dilengkapi bakso aci tulang rangu yang renyah.'),
  (19, 9,  'Seblak Maharasa Komplit', 16000.00, 'Sedang', 'Isian kerupuk, makaroni, sosis, telur, dan sawi.'),
  (20, 10, 'Seblak Seafood Yummy', 25000.00, 'Pedas', 'Cumi, udang, kerang, dan dumpling keju dalam satu mangkuk.'),
  (21, 10, 'Seblak Prasmanan Kampak', 18000.00, 'Ekstra Pedas', 'Ambil topping sepuasnya dengan kuah pedas gurih.'),
  (22, 11, 'Prasmanan Ayuk Mila Kuah Jeletot', 20000.00, 'Super Pedas', 'Kuah merah pekat ekstra rawit dengan aneka frozen food.'),
  (23, 11, 'Prasmanan Ayuk Mila Original', 15000.00, 'Tidak Pedas', 'Pilihan aman dan gurih untuk semua kalangan.'),
  (24, 12, 'Seblak Asli Bandung Komplit', 16000.00, 'Sedang', 'Kerupuk oren khas Bandung, batagor, siomay, dan ceker.'),
  (25, 12, 'Seblak Kering Bandung', 13000.00, 'Pedas', 'Ditumis kering dengan bumbu pedas manis dan daun jeruk.'),
  (26, 13, 'Shakura Seafood Special Bowl', 26000.00, 'Pedas', 'Udang kupas, crabstick, fish roll, dan kerupuk kenyal.'),
  (27, 13, 'Shakura Seblak Prasmanan Premium', 22000.00, 'Sedang', 'Pilihan topping premium di area ruko yang nyaman.'),
  (28, 14, 'Nyablak Level 5 Halilintar', 18000.00, 'Super Pedas', 'Ekstra pedas khusus pencinta cabai di Pangkalpinang.'),
  (29, 14, 'Nyablak Kering Makaroni', 12000.00, 'Ekstra Pedas', 'Camilan seblak kering renyah berbumbu pedas.'),
  (30, 15, 'Seblak Mamah Wildan Hemat', 12000.00, 'Sedang', 'Porsi pas untuk makan siang dengan telur dan kerupuk.'),
  (31, 15, 'Seblak Kuah Sosis Bakso', 15000.00, 'Pedas', 'Kuah rempah kencur dengan potongan bakso dan sosis.'),
  (32, 16, 'Esensi Seblak Creamy Pedas', 21000.00, 'Pedas', 'Kuah gurih creamy berpadu cabai ulek dan topping daging.'),
  (33, 16, 'Esensi Seblak Seafood Komplit', 26000.00, 'Ekstra Pedas', 'Udang, cumi, dan dumpling keju kuah kental.')
ON DUPLICATE KEY UPDATE `menu_name` = VALUES(`menu_name`);

INSERT IGNORE INTO `seblak_toppings` (`place_id`, `topping_name`, `price`)
SELECT DISTINCT pc.`place_id`, 'Dumpling', 3000.00
FROM `place_categories` pc
JOIN `seblak_categories` c ON c.`category_id` = pc.`category_id`
WHERE c.`category_name` = 'Seblak Prasmanan';

INSERT IGNORE INTO `seblak_toppings` (`place_id`, `topping_name`, `price`)
SELECT DISTINCT pc.`place_id`, 'Sosis', 3000.00
FROM `place_categories` pc
JOIN `seblak_categories` c ON c.`category_id` = pc.`category_id`
WHERE c.`category_name` = 'Seblak Prasmanan';

INSERT IGNORE INTO `seblak_toppings` (`place_id`, `topping_name`, `price`)
SELECT DISTINCT pc.`place_id`, topping_list.`topping_name`, 2000.00
FROM `place_categories` pc
JOIN `seblak_categories` c ON c.`category_id` = pc.`category_id`
CROSS JOIN (
  SELECT 'Sayur Sawi' AS `topping_name`
  UNION ALL SELECT 'Jamur Enoki'
  UNION ALL SELECT 'Jamur Salju'
  UNION ALL SELECT 'Mie Instan'
  UNION ALL SELECT 'Mie Biasa'
  UNION ALL SELECT 'Bihun'
  UNION ALL SELECT 'Kwetiaw'
  UNION ALL SELECT 'Telur'
  UNION ALL SELECT 'Kerupuk Oren'
  UNION ALL SELECT 'Kerupuk Mawar Putih'
  UNION ALL SELECT 'Kerupuk Mawar Warna-warni'
  UNION ALL SELECT 'Kerupuk Bawang'
  UNION ALL SELECT 'Kerupuk Tangga'
  UNION ALL SELECT 'Kerupuk Siput'
  UNION ALL SELECT 'Cirawang Pedas'
  UNION ALL SELECT 'Cirawang Ori'
  UNION ALL SELECT 'Makaroni'
  UNION ALL SELECT 'Bakso Ayam'
  UNION ALL SELECT 'Bakso Sapi'
  UNION ALL SELECT 'Odeng'
  UNION ALL SELECT 'Tahu Bakso'
  UNION ALL SELECT 'Ceker Ayam'
  UNION ALL SELECT 'Sayap Ayam'
  UNION ALL SELECT 'Tulang Ayam'
  UNION ALL SELECT 'Pakcoy'
  UNION ALL SELECT 'Jamur Kuping'
  UNION ALL SELECT 'Cuanki Lidah'
  UNION ALL SELECT 'Cuanki Tahu'
  UNION ALL SELECT 'Siomay Kering'
  UNION ALL SELECT 'Pilus'
  UNION ALL SELECT 'Otak-otak Singapur'
  UNION ALL SELECT 'Sosis Jumbo'
  UNION ALL SELECT 'Bakso Ikan'
  UNION ALL SELECT 'Dimsum'
  UNION ALL SELECT 'Fishroll'
  UNION ALL SELECT 'Shrimp Roll'
  UNION ALL SELECT 'Bola Lobster'
  UNION ALL SELECT 'Fish Cake'
  UNION ALL SELECT 'Flower Twister'
) AS topping_list
WHERE c.`category_name` = 'Seblak Prasmanan';

INSERT INTO `place_reviews` (`review_id`, `user_id`, `place_id`, `rating`, `review`) VALUES
  (1, 2, 1, 5, 'Kuah kencurnya berasa banget, tempatnya strategis di Jl. Pahlawan 12!'),
  (2, 3, 6, 5, 'Toping prasmanannya lengkap dan bersih, cocok buat mahasiswa.'),
  (3, 2, 13, 4, 'Ruko nyaman buat nongkrong bareng teman, seblak seafood-nya segar.'),
  (4, 3, 14, 5, 'Buat yang suka pedas wajib coba Nyablak level tingginya!'),
  (5, 2, 16, 5, 'Lokasinya di pusat kota dekat Gedung Nasional, rasanya konsisten enak.')
ON DUPLICATE KEY UPDATE `rating` = VALUES(`rating`);

INSERT IGNORE INTO `favorites` (`user_id`, `place_id`) VALUES
  (2, 1),
  (2, 6),
  (2, 16);

COMMIT;
