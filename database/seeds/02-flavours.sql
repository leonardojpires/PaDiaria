-- Development examples. Run 01-units.sql first.
-- Sample stock: 20 kg per new item. Existing stock and units are preserved.
USE padiaria;
INSERT INTO flavours (name, stock_quantity, unit_id, price)
SELECT seed.name, 20, units.id, 2.00
FROM (
  SELECT 'Chocolate' AS name
  UNION ALL SELECT 'Baunilha'
  UNION ALL SELECT 'Cenoura'
  UNION ALL SELECT 'Limão'
  UNION ALL SELECT 'Laranja'
) AS seed
JOIN units ON units.name = 'Quilograma' AND units.abbreviation = 'kg'
WHERE NOT EXISTS (
  SELECT 1 FROM flavours WHERE flavours.name = seed.name
);
