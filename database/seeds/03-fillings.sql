-- Development examples. Run 01-units.sql first.
-- Sample stock: 20 kg per new item. Existing stock and units are preserved.
USE padiaria;

INSERT INTO fillings (name, stock_quantity, unit_id, price)
SELECT seed.name, 20, units.id, 1.50
FROM (
  SELECT 'Brigadeiro' AS name
  UNION ALL SELECT 'Doce de leite'
  UNION ALL SELECT 'Creme de baunilha'
  UNION ALL SELECT 'Compota de morango'
) AS seed
JOIN units ON units.name = 'Quilograma' AND units.abbreviation = 'kg'
WHERE NOT EXISTS (
  SELECT 1 FROM fillings WHERE fillings.name = seed.name
);
