-- Migration number: 0001 	 Coverage lookup tables (M05-01-CV-01, PD-62)
-- Ported from the WordPress plugin servicio-munguia-cobertura 0.1.0.
-- No foreign keys (same as the original). No wordpress_page_id, no updated_at.

CREATE TABLE coverage_zones (
  zone_key INTEGER PRIMARY KEY CHECK (zone_key BETWEEN 1 AND 4),
  name TEXT NOT NULL,
  slug TEXT NOT NULL UNIQUE,
  visit_fee INTEGER NOT NULL,
  travel_time_approx_minutes INTEGER NOT NULL,
  short_description TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE coverage_municipalities (
  state_code TEXT NOT NULL,
  municipality_code TEXT NOT NULL,
  state_name TEXT NOT NULL,
  state_slug TEXT NOT NULL,
  municipality_name TEXT NOT NULL,
  municipality_slug TEXT NOT NULL,
  has_internal_page INTEGER NOT NULL DEFAULT 0 CHECK (has_internal_page IN (0, 1)),
  PRIMARY KEY (state_code, municipality_code)
);

CREATE TABLE coverage_postal_codes (
  postal_code TEXT PRIMARY KEY CHECK (length(postal_code) = 5),
  state_code TEXT NOT NULL,
  municipality_code TEXT NOT NULL,
  zone_key INTEGER NOT NULL,
  distance_km REAL
);

CREATE INDEX idx_cov_pc_municipality ON coverage_postal_codes (state_code, municipality_code);
CREATE INDEX idx_cov_pc_zone ON coverage_postal_codes (zone_key);

CREATE TABLE coverage_settlements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  postal_code TEXT NOT NULL,
  settlement_type_code TEXT NOT NULL,
  settlement_type TEXT NOT NULL,
  settlement_type_slug TEXT NOT NULL,
  settlement_name TEXT NOT NULL,
  settlement_slug TEXT NOT NULL,
  sort_key TEXT NOT NULL,
  UNIQUE (postal_code, settlement_type_code, settlement_name)
);

CREATE INDEX idx_cov_st_postal ON coverage_settlements (postal_code, sort_key);
