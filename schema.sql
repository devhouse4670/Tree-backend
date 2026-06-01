CREATE DATABASE IF NOT EXISTS family_tree_db;
USE family_tree_db;

CREATE TABLE IF NOT EXISTS members (
  id INT AUTO_INCREMENT PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  gender ENUM('male', 'female', 'other') NOT NULL,
  birth_date DATE,
  death_date DATE,
  bio TEXT,
  photo_url VARCHAR(500),
  father_id INT DEFAULT NULL,
  mother_id INT DEFAULT NULL,
  spouse_id INT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (father_id) REFERENCES members(id) ON DELETE SET NULL,
  FOREIGN KEY (mother_id) REFERENCES members(id) ON DELETE SET NULL,
  FOREIGN KEY (spouse_id) REFERENCES members(id) ON DELETE SET NULL
);

-- Sample data
INSERT INTO members (first_name, last_name, gender, birth_date, bio) VALUES
  ('Robert', 'Anderson', 'male', '1945-03-12', 'Family patriarch. Retired engineer.'),
  ('Margaret', 'Anderson', 'female', '1948-07-22', 'Family matriarch. Schoolteacher for 30 years.'),
  ('James', 'Anderson', 'male', '1972-11-05', 'eldest son. Software developer.'),
  ('Sarah', 'Anderson', 'female', '1975-04-18', 'Daughter. Pediatric nurse.');

-- Set relationships
UPDATE members SET spouse_id = 2 WHERE id = 1;
UPDATE members SET spouse_id = 1 WHERE id = 2;
UPDATE members SET father_id = 1, mother_id = 2 WHERE id = 3;
UPDATE members SET father_id = 1, mother_id = 2 WHERE id = 4;