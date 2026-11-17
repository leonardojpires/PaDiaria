-- Development examples. Run 01-units.sql first.
-- Sample stock: 20 kg per new item. Existing stock and units are preserved.
USE padiaria;

INSERT INTO frosting (name, stock_quantity, unit_id, price)
SELECT seed.name, 20, units.id, 1.00
FROM (
  SELECT 'Ganache de chocolate' AS name
  UNION ALL SELECT 'Chantilly'
  UNION ALL SELECT 'Creme de manteiga'
) AS seed
JOIN units ON units.name = 'Quilograma' AND units.abbreviation = 'kg'
WHERE NOT EXISTS (
  SELECT 1 FROM frosting WHERE frosting.name = seed.name
);
