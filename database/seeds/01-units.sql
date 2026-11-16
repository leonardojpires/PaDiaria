-- Development examples. Requires the stock-unit migration.
-- Preserve existing units, including conflicting names or abbreviations.
INSERT INTO units (name, abbreviation)
SELECT seed.name, seed.abbreviation
FROM (
  SELECT 'Quilograma' AS name, 'kg' AS abbreviation
  UNION ALL SELECT 'Litro', 'l'
  UNION ALL SELECT 'Unidade', 'un'
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM units
  WHERE units.name = seed.name OR units.abbreviation = seed.abbreviation
);
