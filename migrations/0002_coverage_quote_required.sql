-- Migration number: 0002 	 Extreme-case flag (M05-01-CV-02, PD-63, PD-64)
-- Additive. 1 = postal code handled as a custom quote (distance >= its zone's
-- extreme threshold, scripts/coverage/extreme-thresholds.json). Set by the seed.

ALTER TABLE coverage_postal_codes ADD COLUMN quote_required INTEGER NOT NULL DEFAULT 0 CHECK (quote_required IN (0, 1));
