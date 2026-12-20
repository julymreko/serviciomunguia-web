// Coverage lookup (port of SM_Coverage_Query::get_by_postal_code, plugin
// servicio-munguia-cobertura 0.1.0). Contract M05-01-CV-01, sections A2-A3, C3-C4.
import { compareStrings, fold } from './fold.mjs';

export const POSTAL_CODE_RE = /^\d{5}$/;

export class InvalidPostalCodeError extends Error {
  constructor() {
    super('El código postal debe contener exactamente cinco números.');
    this.name = 'InvalidPostalCodeError';
  }
}

export class CoverageConfigurationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'CoverageConfigurationError';
  }
}

const COVERAGE_SQL = `SELECT
    p.postal_code, p.state_code, p.municipality_code, p.zone_key, p.quote_required,
    m.state_name, m.state_slug, m.municipality_name, m.municipality_slug,
    m.has_internal_page
  FROM coverage_postal_codes p
  INNER JOIN coverage_municipalities m
    ON m.state_code = p.state_code AND m.municipality_code = p.municipality_code
  WHERE p.postal_code = ?1
  LIMIT 1`;

const ZONE_SQL = `SELECT zone_key, name, slug, visit_fee, travel_time_approx_minutes, short_description
  FROM coverage_zones
  WHERE zone_key = ?1 AND active = 1
  LIMIT 1`;

const SETTLEMENTS_SQL = `SELECT settlement_type_code, settlement_type, settlement_type_slug,
    settlement_name, settlement_slug, sort_key
  FROM coverage_settlements
  WHERE postal_code = ?1
  ORDER BY sort_key, settlement_name`;

// MariaDB ordered by settlement_type, settlement_name under
// utf8mb4_unicode_520_ci. Emulated: fold(type), type, sort_key, name.
export function compareSettlements(a, b) {
  return (
    compareStrings(fold(a.settlement_type), fold(b.settlement_type)) ||
    compareStrings(a.settlement_type, b.settlement_type) ||
    compareStrings(a.sort_key, b.sort_key) ||
    compareStrings(a.settlement_name, b.settlement_name)
  );
}

function customQuote(postalCode) {
  return {
    status: 'custom_quote',
    covered: false,
    quote_required: true,
    postal_code: postalCode,
    message: 'La ubicación requiere validación y cotización personalizada.',
  };
}

export async function getCoverageByPostalCode(db, rawPostalCode) {
  const postalCode = String(rawPostalCode).trim();
  if (!POSTAL_CODE_RE.test(postalCode)) {
    throw new InvalidPostalCodeError();
  }

  const coverage = await db.prepare(COVERAGE_SQL).bind(postalCode).first();

  // Valid postal code outside the four configured zones, or an extreme case
  // of its zone (PD-63): same custom_quote body, before zone/settlement checks.
  if (!coverage || Number(coverage.quote_required) === 1) {
    return customQuote(postalCode);
  }

  const zoneKey = Number(coverage.zone_key);
  const zoneRow = await db.prepare(ZONE_SQL).bind(zoneKey).first();
  if (!zoneRow) {
    throw new CoverageConfigurationError(`Zone ${zoneKey} does not exist or is inactive.`);
  }

  const { results } = await db.prepare(SETTLEMENTS_SQL).bind(postalCode).all();
  if (!results || results.length === 0) {
    throw new CoverageConfigurationError(
      `Postal code ${postalCode} exists but has no settlements configured.`,
    );
  }

  const rows = [...results].sort(compareSettlements);
  const types = new Map();
  for (const row of rows) {
    const code = String(row.settlement_type_code);
    let type = types.get(code);
    if (!type) {
      type = { code, name: row.settlement_type, slug: row.settlement_type_slug, settlements: [] };
      types.set(code, type);
    }
    type.settlements.push({ name: row.settlement_name, slug: row.settlement_slug });
  }
  const settlementTypes = [...types.values()].map((t) => ({
    code: t.code,
    name: t.name,
    slug: t.slug,
    settlements: t.settlements,
    settlement_count: t.settlements.length,
    selection_required: t.settlements.length > 1,
  }));

  return {
    status: 'standard_coverage',
    covered: true,
    quote_required: false,
    postal_code: postalCode,
    state: {
      code: coverage.state_code,
      name: coverage.state_name,
      slug: coverage.state_slug,
    },
    municipality: {
      code: coverage.municipality_code,
      name: coverage.municipality_name,
      slug: coverage.municipality_slug,
      has_internal_page: Number(coverage.has_internal_page) === 1,
      // No approved replacement for the WordPress page mapping (A2.7).
      page_url: null,
    },
    zone: {
      key: zoneKey,
      name: zoneRow.name,
      slug: zoneRow.slug,
      visit_fee: Math.trunc(Number(zoneRow.visit_fee)),
      travel_time_approx_minutes: Math.trunc(Number(zoneRow.travel_time_approx_minutes)),
      short_description: String(zoneRow.short_description),
    },
    settlement_type_count: settlementTypes.length,
    type_selection_required: settlementTypes.length > 1,
    settlement_types: settlementTypes,
  };
}
