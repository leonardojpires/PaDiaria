CREATE TABLE payments (
  id VARCHAR(255) NOT NULL PRIMARY KEY,
  user_id INT NOT NULL,
  draft JSON NOT NULL,
  amount INT NOT NULL,
  order_id INT NULL UNIQUE,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  CHECK (amount >= 50)
) ENGINE=InnoDB;
