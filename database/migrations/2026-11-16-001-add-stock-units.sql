-- Add staff-managed stock units to an existing PaDiaria catalog.
-- Existing stock quantities remain unassigned (unit_id NULL) until staff selects a unit.

CREATE TABLE units (
  id INT NOT NULL AUTO_INCREMENT,
  name VARCHAR(255) NOT NULL,
  abbreviation VARCHAR(20) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  CONSTRAINT uq_units_name UNIQUE (name),
  CONSTRAINT uq_units_abbreviation UNIQUE (abbreviation)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

ALTER TABLE flavours
  ADD COLUMN unit_id INT NULL,
  ADD KEY idx_flavours_unit (unit_id),
  ADD CONSTRAINT fk_flavours_unit FOREIGN KEY (unit_id)
    REFERENCES units (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE frosting
  ADD COLUMN unit_id INT NULL,
  ADD KEY idx_frosting_unit (unit_id),
  ADD CONSTRAINT fk_frosting_unit FOREIGN KEY (unit_id)
    REFERENCES units (id) ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE fillings
  ADD COLUMN unit_id INT NULL,
  ADD KEY idx_fillings_unit (unit_id),
  ADD CONSTRAINT fk_fillings_unit FOREIGN KEY (unit_id)
    REFERENCES units (id) ON DELETE RESTRICT ON UPDATE RESTRICT;
