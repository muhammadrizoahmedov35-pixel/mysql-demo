-- Muhim: ushbu kodni eski test bazasida emas,
-- yangi, alohida oceanus bazasida bajaring.
CREATE DATABASE IF NOT EXISTS oceanus CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE oceanus;
CREATE TABLE IF NOT EXISTS messages (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  text VARCHAR(500) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS reactions (
  message_id INT NOT NULL,
  visitor CHAR(36) NOT NULL,
  reaction VARCHAR(12) NOT NULL,
  PRIMARY KEY (message_id, visitor)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  message_id INT NOT NULL,
  name VARCHAR(60) NOT NULL,
  text VARCHAR(500) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  INDEX (message_id, id)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS gifts (
  message_id INT NOT NULL,
  visitor CHAR(36) NOT NULL,
  gift_id SMALLINT NOT NULL,
  PRIMARY KEY (message_id, visitor, gift_id)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
