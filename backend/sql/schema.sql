CREATE DATABASE IF NOT EXISTS `todos`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `todos`;

DROP TABLE IF EXISTS `todos`;

CREATE TABLE `todos` (
  `id` CHAR(36) NOT NULL,
  `text` VARCHAR(200) NOT NULL,
  `completed` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  `internal_seq` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_todos_internal_seq` (`internal_seq`),
  KEY `idx_todos_completed_seq` (`completed`, `internal_seq`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
