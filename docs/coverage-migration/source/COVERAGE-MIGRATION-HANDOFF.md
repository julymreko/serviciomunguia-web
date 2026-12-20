# SERVICIOMUNGUIA.COM — Coverage Migration Handoff

## Purpose

This document describes the currently verified WordPress coverage system so Claude Code can migrate it to the approved Cloudflare architecture without inventing missing behavior.

The goal is behavioral parity first. Any redesign, schema simplification, endpoint renaming, response-shape change, or business-rule change requires explicit Product Manager approval.

## Authoritative migration inputs

Use these four files together:

1. `servicio-munguia-cobertura.tar.gz`
   - Complete WordPress plugin implementation.
   - SHA-256: `8666ce3d22003061bbdee1f36aaf480c9a379cda2a3ecb71cefc1e6530c9d3aa`

2. `zonas-cobertura-sm-normalizado.csv`
   - Exact normalized CSV used by the current import flow.
   - 9,890 data rows plus header.
   - SHA-256: `132710d281a024d19a6ce4253c3bc2561223095e4550564f2548267b507c8602`

3. `sm-coverage-data.sql`
   - MariaDB dump of the three coverage tables from staging.
   - SHA-256: `49c5ea1b32ddf51701d6b780d3d2d4e910829d7eedddf814ce71f38f95df96cb`

4. `sm-coverage-zones.json`
   - Extracted commercial/editorial configuration of the four service zones formerly stored in the WordPress `zona_de_servicio` CPT.
   - SHA-256: `a969efdcde508275fb0e933d9636e90e0f6d7c3480db4265f756e8d338866ec2`

Do not use conversation history as the implementation source when these files are available.

## Current implementation components

Plugin files:

- `servicio-munguia-cobertura.php`
- `includes/class-sm-coverage-installer.php`
- `includes/class-sm-coverage-importer.php`
- `includes/class-sm-coverage-query.php`
- `includes/class-sm-coverage-rest.php`
- `includes/class-sm-coverage-shortcode.php`
- `assets/js/sm-coverage-validator.js`
- `assets/css/sm-coverage-validator.css`

Current plugin version: `0.1.0`.

## Current data model

### `wp_sm_municipalities`

Purpose: one canonical municipality/state record per `(state_code, municipality_code)`.

Fields:

- `id` bigint unsigned, auto increment, primary key
- `state_code` char(2), required
- `state_name` varchar(100), required
- `state_slug` varchar(100), required
- `municipality_code` char(3), required
- `municipality_name` varchar(150), required
- `municipality_slug` varchar(150), required
- `has_internal_page` tinyint unsigned, required, default 0
- `wordpress_page_id` bigint unsigned, nullable
- `updated_at` datetime, required

Indexes:

- unique `(state_code, municipality_code)`
- `state_slug`
- `municipality_slug`
- `has_internal_page`

Verified staging row count: **141**.

### `wp_sm_postal_codes`

Purpose: one coverage assignment per postal code.

Fields:

- `postal_code` char(5), primary key
- `state_code` char(2), required
- `municipality_code` char(3), required
- `zone_key` tinyint unsigned, required
- `distance_km` decimal(7,2), nullable
- `updated_at` datetime, required

Indexes:

- primary `postal_code`
- `(state_code, municipality_code)`
- `zone_key`

Verified staging row count: **3,394**.

### `wp_sm_settlements`

Purpose: settlement choices belonging to each covered postal code.

Fields:

- `id` bigint unsigned, auto increment, primary key
- `postal_code` char(5), required
- `settlement_type_code` char(2), required
- `settlement_type` varchar(60), required
- `settlement_type_slug` varchar(80), required
- `settlement_name` varchar(180), required
- `settlement_slug` varchar(190), required
- `updated_at` datetime, required

Indexes:

- unique `(postal_code, settlement_type_code, settlement_name)`
- `postal_code`
- `(postal_code, settlement_type_code)`
- `settlement_slug`

Verified staging row count: **9,890**.

## Current zone configuration

The current query layer does **not** store zone commercial data in the three custom tables. It queries published WordPress posts of type `zona_de_servicio` with `clave_zona` and `activa=1`.

The exported equivalent is:

| key | active | name | slug | visit_fee | travel_time_approx_minutes |
|---:|:---:|---|---|---:|---:|
| 1 | true | Zona 1 | zona-1 | 200 | 120 |
| 2 | true | Zona 2 | zona-2 | 300 | 120 |
| 3 | true | Zona 3 | zona-3 | 350 | 180 |
| 4 | true | Zona 4 | zona-4 | 400 | 360 |

Descriptions are authoritative in `sm-coverage-zones.json`.

For Cloudflare, this WordPress CPT dependency must be removed. The four zone records must live in a Cloudflare-owned source of truth. A D1 `coverage_zones` table is the most direct parity mapping unless the repository already defines another approved configuration mechanism.

## CSV import contract

The importer fully parses and validates the CSV **before starting database writes**.

### Required CSV headers

The following 15 columns are mandatory:

- `codigoPostal`
- `codigoTipoAsentamiento`
- `tipoAsentamiento`
- `slugTipoAsentamiento`
- `asentamiento`
- `slugAsentamiento`
- `codigoMunicipio`
- `municipio`
- `slugMunicipio`
- `codigoEstado`
- `estado`
- `slugEstado`
- `distancia`
- `paginaInternaNormalizada`
- `zonaIdNormalizada`

The source CSV may contain additional columns. They are not required by the current importer.

### Input normalization and validation

Current behavior:

- UTF-8 BOM is stripped from the first header.
- Header names are trimmed.
- Empty rows are skipped.
- `codigoPostal` must match exactly 5 digits.
- `codigoTipoAsentamiento` must match exactly 2 digits.
- `codigoMunicipio` must match exactly 3 digits.
- `codigoEstado` must match exactly 2 digits.
- `zonaIdNormalizada` must be exactly one of `1`, `2`, `3`, `4`.
- `paginaInternaNormalizada` must be exactly `0` or `1`.
- `distancia` accepts comma or period decimal separator, must be numeric and non-negative, and is persisted with 2 decimals.
- Required text fields must not become empty after WordPress sanitization.
- For `codigoEstado=15`, state name and slug are forcibly canonicalized to `Estado de México` / `estado-de-mexico`.

### Consistency constraints inside one CSV

The importer builds three in-memory normalized collections and rejects contradictory repeated records.

Municipality identity:

`state_code | municipality_code`

A repeated municipality key must have exactly the same normalized municipality data.

Postal-code identity:

`postal_code`

A repeated postal code must have exactly the same state, municipality, zone and distance.

Settlement identity:

`postal_code | settlement_type_code | settlement_name`

A repeated settlement key must have exactly the same normalized settlement data.

Any contradiction aborts parsing before writes.

### Write semantics

After successful parsing:

1. The importer loads all existing rows from the three tables.
2. Starts a database transaction.
3. Inserts missing normalized records.
4. Updates existing records only when selected fields changed.
5. Leaves unchanged records untouched.
6. Commits on success.
7. Rolls back on any write exception.

Important parity detail: **the current importer does not delete stale database rows that are absent from the new CSV**.

### Fields compared for updates

Municipalities:

- `state_name`
- `state_slug`
- `municipality_name`
- `municipality_slug`
- `has_internal_page`

Postal codes:

- `state_code`
- `municipality_code`
- `zone_key`
- `distance_km`

Settlement rows:

- `settlement_type`
- `settlement_type_slug`
- `settlement_slug`

`distance_km` is considered changed when absolute numeric difference is greater than `0.001`.

## Current coverage lookup logic

Entry point: `SM_Coverage_Query::get_by_postal_code()`.

### 1. Postal-code input validation

The input is cast to string, trimmed, and must match:

`^\d{5}$`

Invalid format raises `InvalidArgumentException`.

### 2. Coverage row lookup

The query joins postal code to municipality on both:

- `state_code`
- `municipality_code`

It retrieves:

- postal code
- state code
- municipality code
- zone key
- distance
- state name/slug
- municipality name/slug
- internal-page flag
- WordPress page id

### 3. Valid CP absent from coverage table

A syntactically valid 5-digit postal code with no coverage row is **not an API error**.

It returns HTTP 200 with:

```json
{
  "status": "custom_quote",
  "covered": false,
  "quote_required": true,
  "postal_code": "99999",
  "message": "La ubicación requiere validación y cotización personalizada."
}
```

This behavior must be preserved unless explicitly changed.

### 4. Zone lookup

Current WordPress behavior requires:

- post type `zona_de_servicio`
- post status `publish`
- `clave_zona == zone_key`
- `activa == 1`

If the zone does not exist, is unpublished or inactive, the query throws a runtime configuration error.

The returned zone object contains:

- `key`
- `name`
- `slug`
- `visit_fee`
- `travel_time_approx_minutes`
- `short_description`

### 5. Settlement lookup

All settlement rows for the CP are selected and ordered by:

1. `settlement_type ASC`
2. `settlement_name ASC`

If a covered postal code has zero settlement rows, it is considered a configuration error and lookup fails.

### 6. Settlement grouping

Rows are grouped by `settlement_type_code`.

Each type object is:

```json
{
  "code": "09",
  "name": "Colonia",
  "slug": "colonia",
  "settlements": [
    {"name": "San Ángel", "slug": "san-angel"}
  ],
  "settlement_count": 1,
  "selection_required": false
}
```

Rules:

- `settlement_count = settlements.length`
- type-level `selection_required = settlement_count > 1`
- response-level `settlement_type_count = number of type groups`
- response-level `type_selection_required = settlement_type_count > 1`

### 7. Municipality page behavior

Current database contains `has_internal_page`, but the exported staging records currently have `wordpress_page_id = NULL`.

The query exposes `page_url` only when all of these are true:

- `has_internal_page == 1`
- `wordpress_page_id > 0`
- WordPress post status is `publish`

Otherwise `page_url` is `null`.

Cloudflare migration must not invent internal URLs. Preserve `page_url: null` until an approved replacement mapping exists.

### 8. Distance handling

`distance_km` is part of the internal query result and is useful for internal processes, but the REST layer explicitly removes it from the public response.

Do not expose it publicly unless Product Manager approves that change.

## Current public API contract

Current WordPress endpoint:

`GET /wp-json/servicio-munguia/v1/coverage/{postal_code}`

Route is public; no authentication is required.

### Successful standard-coverage response

HTTP status: `200`.

Observed Zone 1 example for `01000`:

```json
{
  "status": "standard_coverage",
  "covered": true,
  "quote_required": false,
  "postal_code": "01000",
  "state": {
    "code": "09",
    "name": "Ciudad de México",
    "slug": "ciudad-de-mexico"
  },
  "municipality": {
    "code": "010",
    "name": "Álvaro Obregón",
    "slug": "alvaro-obregon",
    "has_internal_page": true,
    "page_url": null
  },
  "zone": {
    "key": 1,
    "name": "Zona 1",
    "slug": "zona-1",
    "visit_fee": 200,
    "travel_time_approx_minutes": 120,
    "short_description": "Cobertura cercana dentro de las principales áreas de atención de Servicio Munguía."
  },
  "settlement_type_count": 1,
  "type_selection_required": false,
  "settlement_types": [
    {
      "code": "09",
      "name": "Colonia",
      "slug": "colonia",
      "settlements": [
        {"name": "San Ángel", "slug": "san-angel"}
      ],
      "settlement_count": 1,
      "selection_required": false
    }
  ]
}
```

The public REST response deliberately does not include `distance_km`.

### Verified representative CPs

- Zone 1: `01000`
- Zone 2: `50868`
- Zone 3: `50000`
- Zone 4: `50300`

These should be retained as migration parity fixtures.

Observed special cases:

- `50868` has **2 settlement types**, so `type_selection_required=true`.
- `50300` has one settlement type with **4 settlements**, so the type object's `selection_required=true`.
- `99999` returns `custom_quote` with HTTP 200.

### Cache behavior

Current REST implementation:

- transient key: `sm_coverage_public_{postal_code}`
- server cache duration: 5 minutes
- response header: `Cache-Control: public, max-age=300`
- response header: `X-Robots-Tag: noindex, nofollow`

Cloudflare implementation should preserve externally observable cache semantics unless a deliberate change is approved. Cloudflare Cache API/CDN strategy may replace WordPress transients, but response parity matters.

### Error behavior

Invalid postal-code format:

- WordPress error code: `sm_invalid_postal_code`
- HTTP 400
- message: `El código postal debe contener exactamente cinco números.`

Configuration/data runtime failure:

- WordPress error code: `sm_coverage_configuration_error`
- HTTP 503
- public message: `No fue posible consultar la cobertura en este momento.`

Unexpected failure:

- WordPress error code: `sm_coverage_internal_error`
- HTTP 500
- public message: `Ocurrió un error inesperado al consultar la cobertura.`

The Cloudflare API does not need to reproduce WordPress's wrapper format unless the frontend or approved API contract depends on it, but status codes and user-facing semantics must be preserved.

## Current browser behavior

The current public UI is rendered by shortcode `[sm_coverage_validator]` and enhanced by `sm-coverage-validator.js`.

### Input behavior

- text input
- numeric input mode
- autocomplete `postal-code`
- maximum 5 characters
- input handler strips all non-digits and truncates to 5 digits
- submit rejects anything not matching 5 digits
- accessible status element uses `role=status` and `aria-live=polite`

### Request behavior

- previous in-flight request is aborted using `AbortController`
- GET request
- `Accept: application/json`
- current implementation uses `credentials: same-origin`
- submit/input disabled during request
- button label changes to `Consultando…`

### Standard coverage UI behavior

It renders:

- success heading
- zone short description
- municipality + state
- zone name
- diagnostic visit fee formatted as MXN
- travel time in minutes
- settlement-selection UI

Status message:

`Cobertura localizada. Confirma tu colonia o asentamiento.`

It dispatches bubbling custom event:

`sm:coverage-found`

with:

```js
{ detail: { coverage: data } }
```

### Settlement selection UI behavior

Two selects exist:

1. settlement type
2. settlement/colony

If exactly one settlement type exists, it is selected automatically.

When a type is selected:

- settlement select is populated from that type
- if the selected type has exactly one settlement, that settlement is automatically selected
- selection event is emitted immediately

When settlement changes, the current selection event is emitted.

Bubbling event:

`sm:coverage-selected`

Detail:

```js
{
  coverage: currentCoverage,
  settlement_type: selectedType,
  settlement: selectedSettlement
}
```

### Custom quote UI behavior

Heading:

`Revisaremos personalmente tu ubicación`

Detail text:

`Continúa con la solicitud para que confirmemos disponibilidad, tiempo y tarifa.`

Status message:

`La ubicación requiere cotización personalizada.`

Bubbling event:

`sm:coverage-custom-quote`

Detail:

```js
{
  postal_code: data.postal_code,
  response: data
}
```

### Error UI behavior

Request/API failures clear the previous result and place the public error message in the accessible status node with state `error`.

## Shortcode copy that belongs to the current validator

Eyebrow:

`Zona de servicio`

Title:

`Consulta tu cobertura por código postal`

Intro:

`Consulta la cobertura en tu domicilio. Ingresa tu código postal para conocer la zona, la tarifa de diagnóstico y el tiempo aproximado de desplazamiento.`

Field label:

`Código postal`

Placeholder:

`Ejemplo: 55885`

Button:

`Consultar cobertura`

Legal/operational notice:

`La tarifa corresponde a la visita de diagnóstico y puede abonarse al costo del servicio cuando se autoriza la reparación. Los tiempos están sujetos a tráfico, horario y disponibilidad.`

Note: the current project discussion indicates the validator UI may later be redesigned. Backend/API parity should therefore be separated from visual redesign work.

## Recommended D1 parity model

This section is a migration proposal, not a statement of current WordPress storage.

Use D1 tables equivalent to:

### `coverage_zones`

- `zone_key INTEGER PRIMARY KEY`
- `active INTEGER NOT NULL CHECK (active IN (0,1))`
- `name TEXT NOT NULL`
- `slug TEXT NOT NULL UNIQUE`
- `visit_fee INTEGER NOT NULL`
- `travel_time_approx_minutes INTEGER NOT NULL`
- `short_description TEXT NOT NULL`

### `coverage_municipalities`

- `id INTEGER PRIMARY KEY`
- `state_code TEXT NOT NULL`
- `state_name TEXT NOT NULL`
- `state_slug TEXT NOT NULL`
- `municipality_code TEXT NOT NULL`
- `municipality_name TEXT NOT NULL`
- `municipality_slug TEXT NOT NULL`
- `has_internal_page INTEGER NOT NULL DEFAULT 0 CHECK (has_internal_page IN (0,1))`
- optional future replacement for WordPress page identity only when approved
- `updated_at TEXT NOT NULL`
- unique `(state_code, municipality_code)`

### `coverage_postal_codes`

- `postal_code TEXT PRIMARY KEY`
- `state_code TEXT NOT NULL`
- `municipality_code TEXT NOT NULL`
- `zone_key INTEGER NOT NULL`
- `distance_km NUMERIC`
- `updated_at TEXT NOT NULL`

### `coverage_settlements`

- `id INTEGER PRIMARY KEY`
- `postal_code TEXT NOT NULL`
- `settlement_type_code TEXT NOT NULL`
- `settlement_type TEXT NOT NULL`
- `settlement_type_slug TEXT NOT NULL`
- `settlement_name TEXT NOT NULL`
- `settlement_slug TEXT NOT NULL`
- `updated_at TEXT NOT NULL`
- unique `(postal_code, settlement_type_code, settlement_name)`

Use explicit indexes matching current lookup patterns.

Do not introduce foreign keys solely because D1 supports them unless the migration plan explicitly accepts the operational implications. Current MariaDB tables do not define foreign-key constraints.

## Suggested Cloudflare API boundary

The approved architecture includes a Cloudflare Worker API + D1.

The Worker should implement a public GET lookup whose returned JSON remains compatible with the current browser contract.

Do not choose the final public path by inference if the repository already has an approved API-routing convention. If no path is approved, stop and request Product Manager decision before permanently defining it.

The Worker implementation should:

1. validate exact 5-digit CP format;
2. query postal + municipality;
3. return `custom_quote` for a valid but absent CP;
4. require an active zone;
5. load settlements ordered by type name then settlement name;
6. fail as configuration error if a covered CP has no settlements;
7. group settlements identically;
8. preserve booleans/counts and JSON types;
9. keep `distance_km` internal;
10. preserve cache and noindex response semantics;
11. never depend on WordPress runtime functions.

## Migration acceptance fixtures

At minimum, automated tests must compare target Worker behavior against the verified current responses for:

### Fixture A — single type / single settlement

CP: `01000`

Expected:

- `standard_coverage`
- Zone 1
- fee 200
- travel time 120
- municipality Álvaro Obregón
- one settlement type
- no type selection required
- Colonia / San Ángel

### Fixture B — multiple settlement types

CP: `50868`

Expected:

- `standard_coverage`
- Zone 2
- fee 300
- travel time 120
- municipality Temoaya
- 2 settlement types
- `type_selection_required=true`
- types observed: Colonia and Ranchería

### Fixture C — Zone 3

CP: `50000`

Expected:

- `standard_coverage`
- Zone 3
- fee 350
- travel time 180
- municipality Toluca
- one type / one settlement

### Fixture D — one type / multiple settlements

CP: `50300`

Expected:

- `standard_coverage`
- Zone 4
- fee 400
- travel time 360
- municipality Acambay de Ruíz Castañeda
- one settlement type
- 4 settlements
- type-level `selection_required=true`

### Fixture E — valid but uncovered

CP: `99999`

Expected HTTP 200 payload:

```json
{
  "status": "custom_quote",
  "covered": false,
  "quote_required": true,
  "postal_code": "99999",
  "message": "La ubicación requiere validación y cotización personalizada."
}
```

### Fixture F — invalid format

Examples: `1000`, `ABCDE`, `123456`.

Expected: HTTP 400 semantic equivalent of current invalid-postal-code behavior.

## Data migration verification

After D1 import, verify exact expected cardinalities:

- coverage zones: 4 active zone records
- municipalities: 141
- postal codes: 3,394
- settlements: 9,890

Also verify:

- every postal code references an existing municipality by `(state_code, municipality_code)`;
- every postal code has `zone_key` 1-4;
- every postal code has at least one settlement;
- every zone key used by postal codes maps to an active zone;
- no duplicate settlement unique keys exist;
- representative API fixture responses match current staging semantically and structurally.

## WordPress dependencies that must disappear

Cloudflare implementation must not require:

- `$wpdb`
- `get_posts()`
- `get_post_meta()`
- `get_post_status()`
- `get_permalink()`
- WordPress transients
- WordPress REST registration
- WordPress shortcode rendering
- WordPress script/style enqueue APIs
- WordPress sanitization helpers at runtime

Equivalent deterministic validation/normalization must be implemented in the new stack where required.

## Important non-obvious behaviors to preserve

1. A valid unknown CP is a business-flow result (`custom_quote`), not a 404.
2. Zone configuration failure is a service/configuration error, not `custom_quote`.
3. Covered CP with no settlements is a configuration error.
4. Public API hides `distance_km`.
5. Settlement ordering is deterministic by type name, then settlement name.
6. Type grouping key is the 2-digit settlement type code, not its name or slug.
7. Selection booleans are derived from counts; they are not stored.
8. Current import is additive/update-only and does not remove stale records.
9. State code 15 is forcibly canonicalized to `Estado de México` during import.
10. Current staging carries `has_internal_page` flags but `page_url` is null because WordPress page IDs are null.

## Claude Code execution rules

Before implementation:

1. Read repository governance and active phase/milestone files according to `docs/CONTEXT-PROTOCOL.md`.
2. Confirm that coverage migration is inside the approved current scope.
3. Inspect existing Worker API and D1 conventions before naming routes, bindings, migrations or directories.
4. Treat this document and the four input artifacts as migration evidence, not permission to change product behavior.

Do not:

- modify production;
- infer an API route if repository conventions/approval are missing;
- redesign the validator while implementing backend parity unless explicitly assigned;
- expose `distance_km` publicly;
- silently change fees, times, copy or zone membership;
- silently change unknown-CP behavior;
- silently add destructive import synchronization;
- invent municipality internal-page URLs.

## Required implementation deliverables

Exact filenames depend on repository conventions and must be discovered from the repository rather than invented here. The implementation scope should produce the equivalents of:

- D1 schema/migration for coverage data and zone configuration;
- deterministic seed/import path for the verified dataset;
- Worker coverage-query service;
- public Worker endpoint compatible with the current response contract;
- frontend integration replacing the WordPress REST URL;
- automated parity tests for fixtures A-F;
- data cardinality/integrity verification;
- migration documentation recording any approved deviations.

## STOP conditions

Stop and request Product Manager clarification if any of these is undefined or contradictory in the current repository:

- final Worker API route/path;
- whether current validator UI is to be preserved or redesigned in this milestone;
- canonical replacement for municipality internal pages;
- whether CSV re-import must preserve the current non-destructive behavior or become authoritative/destructive synchronization;
- whether zone commercial values should live in D1 or another already-approved configuration source;
- any discrepancy between these verified current artifacts and newer repository authority.

## Definition of parity completion

Coverage backend migration is not complete merely because data exists in D1.

It is complete only when:

- all expected row counts and integrity checks pass;
- fixtures A-F pass;
- JSON field names/types and selection semantics match current behavior;
- unknown CP behavior matches;
- public distance remains hidden;
- active-zone failure and missing-settlement failure remain configuration errors;
- caching/noindex semantics are intentionally implemented;
- frontend consumes the Cloudflare endpoint successfully;
- no WordPress runtime dependency remains in the migrated coverage path;
- applicable project testing and publication gates pass.
