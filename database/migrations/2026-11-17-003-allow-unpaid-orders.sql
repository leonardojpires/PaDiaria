-- Confirmed orders await staff acceptance before payment is requested.
ALTER TABLE orders MODIFY COLUMN payment_type VARCHAR(50) NULL;
