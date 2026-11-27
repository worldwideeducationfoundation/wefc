-- Online giving moves from Donorbox to the site's own donation page (Stripe).

-- Every Donate button and link now goes to /donate. A saved setting or menu
-- item pointing at Donorbox would otherwise keep sending donors there.
UPDATE settings SET value = '/donate' WHERE setting_key = 'donate_url' AND value LIKE '%donorbox.org%';
DELETE FROM settings WHERE setting_key = 'donorbox_campaign';
UPDATE nav_items SET href = '/donate' WHERE href LIKE '%donorbox.org%';

-- Page texts that described the Donorbox form.
DELETE FROM content_blocks WHERE value LIKE '%Donorbox%';

-- One row per payment Stripe confirms (the first payment of every gift, and
-- each later month of a monthly gift): what a tax receipt is made from.
-- stripe_id is the Checkout Session (cs_…) or, for later months, the
-- invoice (in_…); unique, so a webhook Stripe sends twice is stored once.
CREATE TABLE donations (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  stripe_id VARCHAR(255) NOT NULL,
  kind ENUM('gift','monthly_renewal') NOT NULL DEFAULT 'gift',
  frequency ENUM('once','monthly') NOT NULL DEFAULT 'once',
  amount DECIMAL(10,2) NOT NULL,
  currency CHAR(3) NOT NULL DEFAULT 'CAD',
  livemode TINYINT(1) NOT NULL DEFAULT 0,
  email VARCHAR(200) NULL,
  first_name VARCHAR(100) NULL,
  last_name VARCHAR(100) NULL,
  phone VARCHAR(40) NULL,
  street VARCHAR(200) NULL,
  city VARCHAR(100) NULL,
  province CHAR(2) NULL,
  postal_code VARCHAR(7) NULL,
  anonymous TINYINT(1) NOT NULL DEFAULT 0,
  dedication_type VARCHAR(10) NULL,
  dedication_name VARCHAR(200) NULL,
  message TEXT NULL,
  gift_option VARCHAR(20) NULL,
  gift_items TEXT NULL,
  subscription_id VARCHAR(255) NULL,
  receipt_sent_at DATETIME NULL,
  paid_at DATETIME NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donations_stripe (stripe_id),
  KEY idx_donations_paid (paid_at),
  KEY idx_donations_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
