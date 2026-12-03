USE `sebloc`;

CREATE TABLE IF NOT EXISTS `seblak_toppings` (
  `topping_id` int NOT NULL AUTO_INCREMENT,
  `place_id` int NOT NULL,
  `topping_name` varchar(100) NOT NULL,
  `price` decimal(12,2) NOT NULL,
  PRIMARY KEY (`topping_id`),
  UNIQUE KEY `uq_seblak_toppings_place_name` (`place_id`, `topping_name`),
  KEY `idx_seblak_toppings_place` (`place_id`),
  CONSTRAINT `chk_seblak_toppings_price` CHECK (`price` >= 0),
  CONSTRAINT `fk_seblak_toppings_place` FOREIGN KEY (`place_id`)
    REFERENCES `seblak_places` (`place_id`) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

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
