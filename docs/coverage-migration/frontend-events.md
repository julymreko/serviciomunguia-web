# Coverage validator — frontend events

Source: task M05-02-CV-01 (contract `contract-r1.md` §3.5). The dispatch target, the
`bubbles` flag and the baseline `detail` shape are taken verbatim from the WordPress
plugin script `servicio-munguia-cobertura/assets/js/sm-coverage-validator.js`.

All three events are dispatched on the validator element itself, i.e. the element
carrying `[data-sm-coverage-validator]` (`section#zonas-de-cobertura.sm-zone-validator`).
All three set `bubbles: true`.

## `sm:coverage-found`

Fired when a standard-coverage result is rendered (immediately after the result card is
inserted and the status is set to success).

- Target: `section[data-sm-coverage-validator]`
- `bubbles`: `true`
- Baseline source: plugin lines 336–343.

| Field | Type | Source |
|---|---|---|
| `coverage` | object | the full `standard_coverage` API response (`worker/coverage.mjs`) |

## `sm:coverage-selected`

Fired when the settlement is determined: immediately for a single settlement, or after
the visitor picks a type/colonia in the selection block.

Order: `sm:coverage-found` is dispatched first in every standard-coverage path, then
`sm:coverage-selected` (immediately for a single settlement, otherwise after the choice).

- Target: `section[data-sm-coverage-validator]`
- `bubbles`: `true`
- Baseline source: plugin lines 125–134.

| Field | Type | Source |
|---|---|---|
| `coverage` | object | the full `standard_coverage` API response (baseline field) |
| `settlement_type` | object | the selected type `{ code, name, slug, settlements, settlement_count, selection_required }` (baseline field) |
| `settlement` | object | the selected settlement `{ name, slug }` (baseline field) |
| `postal_code` | string | added for Contacto prefill (`coverage.postal_code`) |
| `state` | object | added for Contacto prefill: `{ code, name }` |
| `municipality` | object | added for Contacto prefill: `{ code, name }` |
| `zone` | object | added for Contacto prefill: `{ key, name }` |
| `visit_fee` | number | added for Contacto prefill (`coverage.zone.visit_fee`) |
| `travel_time_approx_minutes` | number | added for Contacto prefill (`coverage.zone.travel_time_approx_minutes`) |

The six added Contacto-prefill fields keep the baseline fields unchanged (none is
renamed); `postal_code`, `state`, `municipality`, `zone`, `visit_fee` and
`travel_time_approx_minutes` are the fields that the baseline detail did not already
carry.

## `sm:coverage-custom-quote`

Fired when the API answers `status: "custom_quote"` (postal codes outside the four
zones, and the PD-63 extreme postal codes — the API answers both identically).

- Target: `section[data-sm-coverage-validator]`
- `bubbles`: `true`
- Baseline source: plugin lines 382–390.

| Field | Type | Source |
|---|---|---|
| `postal_code` | string | `data.postal_code` |
| `response` | object | the full `custom_quote` API response |
