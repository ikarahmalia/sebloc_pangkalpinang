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
SELECT DISTINCT pc.`place_id`, 'Dumpling', 3000.00
FROM `place_categories` pc
JOIN `seblak_categories` c ON c.`category_id` = pc.`category_id`
WHERE c.`category_name` = 'Seblak Prasmanan';

INSERT IGNORE INTO `seblak_toppings` (`place_id`, `topping_name`, `price`)
SELECT DISTINCT pc.`place_id`, 'Sosis', 3000.00
FROM `place_categories` pc
JOIN `seblak_categories` c ON c.`category_id` = pc.`category_id`
WHERE c.`category_name` = 'Seblak Prasmanan';
