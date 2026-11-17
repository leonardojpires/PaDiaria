-- Development only. All three accounts use: PaDiaria-demo-2026!
-- This bcrypt hash was generated with the application's cost of 12.
-- Existing accounts, passwords and roles are never changed.
USE padiaria;

INSERT INTO users (name, email, password, role)
SELECT seed.name, seed.email,
  '$2b$12$fCmJe1VCiDCDNKzD5cdUb.8MRRnhOAbcDKddK3cJZMeVJ5xwt6cPa',
  seed.role
FROM (
  SELECT 'Cliente de demonstração' AS name, 'cliente@padiaria.test' AS email, 'customer' AS role
  UNION ALL SELECT 'Equipa de demonstração', 'equipa@padiaria.test', 'staff'
  UNION ALL SELECT 'Administrador de demonstração', 'admin@padiaria.test', 'admin'
) AS seed
WHERE NOT EXISTS (
  SELECT 1 FROM users WHERE users.email = seed.email
);
