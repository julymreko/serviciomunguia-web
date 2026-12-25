-- Migration number: 0003 	 Contact/booking requests (M05-11-CT-01, PD-80)
-- Additive, same D1 COVERAGE_DB. Never stores distance_km or the raw IP
-- (only an HMAC of it). `references` is an SQL reserved word, so the column
-- is named `reference_notes`.

CREATE TABLE contact_folio_counters (
  year INTEGER PRIMARY KEY,
  last INTEGER NOT NULL
);

CREATE TABLE contact_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folio TEXT NOT NULL UNIQUE,
  submission_id TEXT NOT NULL UNIQUE,
  status TEXT NOT NULL DEFAULT 'recibida',
  created_at TEXT NOT NULL,
  service TEXT,
  postal_code TEXT,
  state_municipality TEXT,
  colony TEXT,
  settlement_type TEXT,
  street TEXT,
  exterior_number TEXT,
  interior_number TEXT,
  reference_notes TEXT,
  brand TEXT,
  brand_other TEXT,
  issue TEXT,
  preferred_time TEXT,
  name TEXT,
  phone_country TEXT,
  phone_e164 TEXT,
  email TEXT,
  privacy_accepted_at TEXT,
  coverage_status TEXT,
  zone_key INTEGER,
  visit_fee INTEGER,
  travel_time_minutes INTEGER,
  flag_review_coverage INTEGER NOT NULL DEFAULT 0,
  flag_unlisted_brand INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT
);

CREATE INDEX idx_contact_ip_created ON contact_requests (ip_hash, created_at);
CREATE INDEX idx_contact_email_created ON contact_requests (email, created_at);
