-- Development example. Running this resets the base rate to EUR 20.00/kg.
UPDATE cake_pricing
SET price_per_kg = 20.00
WHERE id = 1;
