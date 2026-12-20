# PD-63 — Average travel time per zone and extreme cases to separate quotation

Date: 2026-12-19
Decision owner: Product Manager (Julian Cely)

## Decision 1: average travel time per zone (PM APPROVED)

| Zone | Average travel time |
|---|---|
| Zona 1 | 60 minutes |
| Zona 2 | 75 minutes |
| Zona 3 | 130 minutes |
| Zona 4 | 200 minutes |

These replace, everywhere in the product, the previous values: the data values 120 / 120 / 180 / 360 minutes (`sm-coverage-zones.json`, table `coverage_zones`, the validator result) and the page cards (40-60 / 60-90 / 90-180 / more than 180 minutes). Every place that shows a travel time must be corrected from this table.

Basis: 13 postal codes measured in Google Maps from the Zocalo, departure Monday 2026-12-21 at 09:00 local time (typical-traffic range, midpoint), and a linear fit (about 36 min + 1.6 min per km of the `distancia` column) applied to each zone's postal-code distribution. Sample is small (13 points, one departure time); the values are a business decision, not an exact measurement.

## Decision 2: extreme cases (PM APPROVED)

A postal code whose estimated travel time exceeds its zone average by 30 minutes or more is NOT quoted with the fixed fee and time. It is handled as a separate (custom) quotation, and the administrator must be alerted.

Thresholds approved, on the `distancia` column (km):

- Zona 1: `distancia` >= 30 km (8 postal codes: Milpa Alta 7, Tlalpan 1)
- Zona 4: `distancia` >= 130 km (83 postal codes: Tlatlaya, Amatepec, Luvianos, part of Tejupilco)
- Zona 2 and Zona 3: no extreme threshold for now (no measured sample exceeded +30 minutes)

Behavior: the lookup returns `custom_quote` for those postal codes, with the same response shape as an out-of-zone postal code. The alert to the administrator is implemented with the Contacto form (ZeptoMail), not before.

## Not decided here

- The measurement is a sample; the thresholds can be refined later with more postal codes.
- Implementation: a new task (backend: zone values and extreme rule; frontend: cards and validator). Not authorized by this record.
