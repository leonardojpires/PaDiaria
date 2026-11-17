-- Add staff-managed fixed add-on prices for catalog selections.
-- Prices are EUR; calculate the cake base separately from weight in kg.
ALTER TABLE flavours
  ADD COLUMN price DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD CONSTRAINT chk_flavours_price CHECK (price >= 0);

ALTER TABLE fillings
  ADD COLUMN price DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD CONSTRAINT chk_fillings_price CHECK (price >= 0);

ALTER TABLE frosting
  ADD COLUMN price DECIMAL(10,2) NOT NULL DEFAULT 0,
  ADD CONSTRAINT chk_frosting_price CHECK (price >= 0);

CREATE TABLE cake_pricing (
  id TINYINT NOT NULL,
  price_per_kg DECIMAL(10,2) NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT chk_cake_pricing_singleton CHECK (id = 1),
  CONSTRAINT chk_cake_pricing_price CHECK (price_per_kg >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

INSERT INTO cake_pricing (id, price_per_kg) VALUES (1, 0);
