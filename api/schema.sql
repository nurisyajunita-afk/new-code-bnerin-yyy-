-- api/schema.sql - Database schema for NURISYA
-- Note: Database sudah dibuat otomatis oleh InfinityFree
-- Gunakan phpMyAdmin untuk import script ini

-- Items table
CREATE TABLE IF NOT EXISTS `items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `classification` VARCHAR(100) NOT NULL,
  `movement` VARCHAR(50) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `min_stock` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(50) NOT NULL,
  `description` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_items_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Requests table
CREATE TABLE IF NOT EXISTS `requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_number` VARCHAR(50) NOT NULL,
  `date` DATE NOT NULL,
  `requester` VARCHAR(255) NOT NULL,
  `division` VARCHAR(100) NOT NULL,
  `item` VARCHAR(255) NOT NULL,
  `quantity` INT NOT NULL,
  `reason` TEXT,
  `status` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_requests_number` (`request_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications table
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `type` VARCHAR(50) NOT NULL,
  `message` VARCHAR(255) NOT NULL,
  `target_role` VARCHAR(50) DEFAULT NULL,
  `request_number` VARCHAR(50) DEFAULT NULL,
  `item_id` INT UNSIGNED DEFAULT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_target_read` (`target_role`,`is_read`),
  KEY `idx_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Items table
CREATE TABLE IF NOT EXISTS `items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `name` VARCHAR(255) NOT NULL,
  `category` VARCHAR(100) NOT NULL,
  `type` VARCHAR(50) NOT NULL,
  `classification` VARCHAR(100) NOT NULL,
  `movement` VARCHAR(50) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `min_stock` INT NOT NULL DEFAULT 0,
  `status` VARCHAR(50) NOT NULL,
  `description` TEXT,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_items_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Requests table
CREATE TABLE IF NOT EXISTS `requests` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `request_number` VARCHAR(50) NOT NULL,
  `date` DATE NOT NULL,
  `requester` VARCHAR(255) NOT NULL,
  `division` VARCHAR(100) NOT NULL,
  `item` VARCHAR(255) NOT NULL,
  `quantity` INT NOT NULL,
  `reason` TEXT,
  `status` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_requests_number` (`request_number`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
