-- The donation form now asks for the donor's country instead of a Canadian
-- mailing address. The old address columns stay for any gifts already stored.
ALTER TABLE donations ADD COLUMN country VARCHAR(100) NULL AFTER phone;
