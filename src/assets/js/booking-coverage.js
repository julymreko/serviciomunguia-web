// "Agendar diagnóstico" coverage helpers (M05-10-AG-02, PD-79).
// Pure module: no DOM, no fetch, no network, no storage. Unit-tested by
// test/booking-coverage.test.mjs.

// Colony options for the step-2 select, grouped by settlement type, in API
// order. `value` is a running index, unique across types; `label` and
// `settlement` are the settlement name.
export function colonyOptions(coverage) {
  const types = (coverage && coverage.settlement_types) || [];
  let index = 0;
  return types.map((type) => ({
    type: type.name,
    options: (type.settlements || []).map((settlement) => ({
      value: String(index++),
      label: settlement.name,
      settlement: settlement.name,
      typeName: type.name,
      typeCode: type.code,
      slug: settlement.slug,
    })),
  }));
}

// "{state.name} · {municipality.name}".
export function municipalityText(coverage) {
  return `${coverage.state.name} · ${coverage.municipality.name}`;
}

// "Zona {key} · ${visit_fee} · Aprox. {min} min".
export function zoneSummary(zone) {
  return `Zona ${zone.key} · $${zone.visit_fee} · Aprox. ${zone.travel_time_approx_minutes} min`;
}

// "Zona {key} · visita ${visit_fee} · Aprox. {min} min".
export function coverageLine(zone) {
  return `Zona ${zone.key} · visita $${zone.visit_fee} · Aprox. ${zone.travel_time_approx_minutes} min`;
}
