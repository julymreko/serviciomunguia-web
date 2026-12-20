# Reference Section Extraction — Zonas de cobertura (`#cobertura`)

Follows `REFERENCE-EXTRACTION-WORKFLOW.md` and `REFERENCE-SECTION-TEMPLATE.md`. Evidence states: OBSERVED / PM APPROVED / UNKNOWN / NOT APPLICABLE. Milestone M05-02, step 1 of PD-60.

## 1. Reference Identification
- Section name: Zonas de cobertura (`<section id="cobertura" class="brxe-section sm-zone-section">`), including the embedded coverage validator (WordPress plugin `servicio-munguia-cobertura`, shortcode output `<section id="zonas-de-cobertura" class="sm-zone-validator">`).
- Reference URL: `https://staging.serviciomunguia.com/inicio-bricks/#cobertura`
- Reference environment: WordPress + Bricks staging.
- Viewport: 1920 × 945, 1024 × 1366, 820 × 1180, 844 × 414 (Mobile Landscape), 390 × 844 (the five viewports of Phase 04), measured with browser viewport emulation.
- Extraction date: 2026-12-19
- Extractor: Claude (read-only; built-in browser, DOM and `document.styleSheets` inspection; no change to the reference).
- Evidence state: OBSERVED

## 2. Section Purpose
- Purpose: tell the visitor where Servicio Munguía works, how the four zones differ, and let the visitor check a postal code (CP) for zone, diagnostic fee and approximate travel time. OBSERVED (copy of the section).
- User goal: know whether the home is covered before booking.
- Content priority: heading and notice, map, four zone cards, featured localities, CP validator.
- Evidence state: OBSERVED
- Evidence references: DOM text of `#cobertura`.

## 3. Content Hierarchy
Source order, texts verbatim (OBSERVED). Heading outline: H2, H3, H4 ×4, H3, H4 ×2, then a second H2 inside the validator.

1. Eyebrow: `COBERTURA` (div, uppercase by CSS; the DOM text is already uppercase).
2. H2: `Consulta la cobertura en tu domicilio`
3. Intro: `Ingresa tu código postal para conocer la zona, la tarifa de diagnóstico y el tiempo aproximado de desplazamiento.`
4. Notice, primary (bold): `Actualmente atendemos códigos postales de Ciudad de México y distintos municipios de la Zona Metropolitana del Valle de México y del Estado de México.`
5. Notice, secondary: `La cobertura, disponibilidad, tiempo estimado de llegada y tarifa de diagnóstico se confirman antes de agendar.`
6. Three map images (one visible per viewport, see sections 8 and 9).
7. H3: `Conoce nuestras cuatro zonas de atención`, then four cards (H4 title, description, two meta lines):
   - Zona 1: `Cobertura prioritaria en zonas cercanas a nuestra base de operación, sujeta a disponibilidad según código postal.` / `Tiempo estimado de traslado: 40 a 60 minutos` / `Disponibilidad confirmada por código postal`
   - Zona 2: `Atención en zonas con mayor distancia de traslado, validando previamente disponibilidad y condiciones del servicio según código postal.` / `Tiempo estimado de traslado: 60 a 90 minutos` / same second meta.
   - Zona 3: `Cobertura para zonas con mayor distancia de traslado, sujeta a evaluación de disponibilidad y programación previa según código postal.` / `Tiempo estimado de traslado: 90 a 180 minutos` / same second meta.
   - Zona 4: `Cobertura extendida en zonas más alejadas, disponible mediante confirmación previa de código postal y agenda.` / `Tiempo estimado de traslado: Más de 180 minutos` / same second meta.
8. H3: `Localidades destacadas dentro de nuestra cobertura`, then two cards:
   - `Ciudad de México`: `Atención en alcaldías seleccionadas de la Ciudad de México, validando disponibilidad mediante código postal.`
   - `Estado de México`: `Atención en municipios seleccionados de la Zona Metropolitana del Valle de México, confirmando cobertura antes de agendar.`
9. Validator: eyebrow `Zona de servicio`; H2 `Consulta tu cobertura por código postal`; intro `Consulta la cobertura en tu domicilio. Ingresa tu código postal para conocer la zona, la tarifa de diagnóstico y el tiempo aproximado de desplazamiento.`; label `Código postal`; input placeholder `Ejemplo: 55885`; button `Consultar cobertura`; empty status line (`role="status"`, `aria-live="polite"`); hidden result container; notice `La tarifa corresponde a la visita de diagnóstico y puede abonarse al costo del servicio cuando se autoriza la reparación. Los tiempos están sujetos a tráfico, horario y disponibilidad.`
- CTAs: none outside the validator button. Links in the section: 0.
- Evidence state: OBSERVED
- Evidence references: `outerHTML` of `#cobertura` (10,800 characters, scripts removed).

## 4. DOM / Structural Hierarchy
- Outer container: `section#cobertura.sm-zone-section` > `div.sm-zone` (max 1240 px).
- Child hierarchy: `.sm-zone-overview` (grid: `.sm-zone-content` with eyebrow, H2, intro, `.sm-zone-notice`; `.sm-zone-map` with 3 `<img>`), `.sm-zone-areas` (H3 + `.sm-zone-grid` with 4 `.sm-zone-card`), `.sm-zone-localities` (H3 + `.sm-zone-localities-grid` with 2 `.sm-zone-locality-card`), `.sm-zone-validator` (Bricks container) > shortcode > `section#zonas-de-cobertura.sm-zone-validator[data-sm-coverage-validator][data-endpoint]` > `.sm-zone-validator__inner` > header, form, status, result, notice.
- Semantic elements: section, h2, h3, h4, label, form, input, button, p. No lists, no landmarks beyond the two sections. The page-level ids: `cobertura` and `zonas-de-cobertura`.
- Repeated components: zone card ×4, locality card ×2.
- Source order: as in section 3.
- Evidence state: OBSERVED

## 5. Layout and Spacing
All values OBSERVED (computed style and `getBoundingClientRect`). Root font size of the site is 10 px (`1rem = 10px`; the clamp values below resolve accordingly).
- Section: `padding-block clamp(72px, 8vw, 132px)`, `padding-inline clamp(20px, 4vw, 50px)`, white background. `.sm-zone`: width 100%, max-width 1240 px, flex column, gap 72 px (48 px at ≤ 767).
- Overview grid: ≥ 992: columns 0.92fr / 1.08fr, gap 0, the map overlaps the text column by 48 px (`width: calc(100% + 48px); margin-left: -48px`, text column z-index 2); ≤ 991: one column, gap 32 px (24 px at ≤ 767).
- Zone grid: 4 columns (gap 24 px) → 2 columns at ≤ 991 → 1 column at ≤ 600.
- Localities grid: 2 columns, gap 24 px.
- Card: padding 24 px, gap 14 px (locality card gap 12 px). Validator inner: padding `clamp(24px, 5vw, 56px)`, form grid `1fr auto` gap 12 px; result summary and selection grids 2 columns.
- Measurements per viewport (width × height of key boxes, in px):

| Viewport | Section height | Overview columns | Map box | Zone cards (w × h) | Locality cards (w × h) | Validator box | Horizontal scroll |
|---|---|---|---|---|---|---|---|
| 1920 × 945 | 1901 | 570 / 670 | 670 × 419 | 4 × 292 × 318 | 2 × 608 × 134 | 1240 × 427 | no |
| 1024 × 1366 | 1929 | 426 / 501 | 501 × 427 | 4 × 214 × 427 | 2 × 451 × 154 | 927 × 417 | no |
| 820 × 1180 | 2252 | 739 | 739 × 308 | 2 × 2 of 358 × 270 | 2 × 358 × 154 | 739 × 410 | no |
| 844 × 414 | 2247 | 761 | 761 × 317 | 2 × 2 of 369 × 250–270 | 2 × 369 × 154 | 761 × 412 | no |
| 390 × 844 | 3675 | 350 | 350 × 759 | 4 × 350 × 246–270 | 2 × 163 × 342 | 350 × 581 | no |

- Evidence state: OBSERVED
- Evidence references: 85 CSS rules read from `document.styleSheets` (selectors `sm-zone*`).

## 6. Typography
- Body font: Open Sans (inherited). Headings: Inter, weight 700, color `rgb(17,17,17)` (OBSERVED).
- Eyebrow: 13 px, 700, line-height 1, letter-spacing 0.12em, uppercase, color `--sm-primary`; a 32 × 3 px rounded bar precedes it (`::before`).
- H2 `.sm-zone-title`: `clamp(2.125rem, 3.6vw, 3.125rem)`, line-height 1.15, `text-wrap: balance`, margin-bottom 1.25em. Measured 31.25 px (≥ 1024), 29.52 / 30.38 (820 / 844), 21.25 (390).
- H3 `.sm-zone-subtitle`: `clamp(1.8rem, 2.4vw, 2.4rem)`, line-height 1.25. Measured 24 / 19.68 / 20.26 / 18 px.
- Intro 18 px / 1.7, `--sm-text-secondary`. Notice primary 15 px, 700, `--sm-dark-soft`; secondary 14 px / 1.55.
- Zone card title (H4): `clamp(1.8rem, 1.6vw, 2.1rem)`, `--sm-primary` (21 px at 1920, 18 px elsewhere); description 15 px / 1.6; meta 14 px, 600, `--sm-dark-soft`. Locality title `clamp(1.7rem, 1.4vw, 2rem)`; text 15 px / 1.6.
- Validator: H2 33.6 px Inter (no size rule of its own; it inherits the theme H2); label 14 px 700; notice 0.84rem / 1.55; status 0.94rem.
- Evidence state: OBSERVED

## 7. Colors and Visual Treatment
- Tokens (OBSERVED, `:root`): `--sm-primary #1a2ad3`, `--sm-text-secondary #526078`, `--sm-dark-soft #111a38`, `--sm-white #ffffff`, `--sm-radius-sm 12px`, `--sm-radius-md 18px`.
- Notice: background `rgb(242,245,255)`, 4 px left border `--sm-primary`, other borders `rgba(26,42,211,.24)`, radius 12 px.
- Cards: white, 1 px `rgba(26,42,211,.12)`, radius 18 px, shadow `0 12px 28px rgba(26,42,211,.08), 0 2px 8px rgba(15,23,42,.04)` (locality cards `0 10px 24px … .07`, `0 2px 6px`).
- Map: radius 18 px, `overflow: hidden`, `object-fit: cover`.
- Validator (plugin CSS, own palette, OBSERVED): primary `#1a2ad3` / dark `#111eaa`, text `#111111`, muted `#60646c`, border `#d9dce5`, surface soft `#f6f7fb`, success `#137333` on `#edf7f0`, notice `#8a5700` on `#fff7e6`, error `#b3261e`; inner radius 18 px, shadow `0 18px 50px rgba(17,17,17,.08)`; inputs and button radius 10 px, min-height 52 px; result card radius 14 px, rows radius 10 px.
- Gradients: none. Decoration: the eyebrow bar only.
- Evidence state: OBSERVED

## 8. Assets and Media
Three map images, WebP, served from `https://staging.serviciomunguia.com/wp-content/uploads/2026/08/`; all 15 variants answered HTTP 200 (bytes from `Content-Length`). SHA-256 values are NOT computed in this extraction; the implementation task records them at transfer.

| Image | `src` / displayed size | Variants (width: bytes) | Shown at |
|---|---|---|---|
| `mapa-cobertura-cdmx-desktop` | 1024 × 640 | 300: 7,546; 768: 46,830; 1024: 78,438; 1536: 147,568; 1600 (original): 319,874 | ≥ 992 |
| `mapa-cobertura-cdmx-horizontal` | 1024 × 427 | 300: 4,328; 768: 27,196; 1024: 46,178; 1536: 91,840; 1800 (original): 245,296 | 479 to 991 |
| `mapa-cobertura-cdmx-movil` | 473 × 1024 | 138: 6,188; 473: 65,514; 709: 129,214; 768: 146,840; 900 (original): 365,620 | ≤ 478 |

- Alt text: desktop and horizontal `Mapa de cobertura de Servicio Munguía en Ciudad de México y Zona Metropolitana`; mobile `Mapa vertical de cobertura de Servicio Munguía en Ciudad de México y Zona Metropolitana`.
- Loading: Bricks lazy loading (`data-src`, `data-srcset`, placeholder SVG). `sizes`: `(max-width: 1024px) 100vw, 1024px` for desktop and horizontal; `(max-width: 473px) 100vw, 473px` for mobile.
- Icons: none. Fit: `object-fit: cover`, height 100% of the map box.
- Evidence state: OBSERVED
- UNKNOWN: the content of each map (zones and colors drawn) was not inspected visually in this extraction. NOT critical for layout; relevant if the PM wants the maps to reflect the PD-63 times (they carry no times as far as the DOM shows, but the image content is not read).

## 9. Responsive Behavior
Breakpoints OBSERVED from the CSS: 991, 767, 678 (validator 680), 600, 478.
### Desktop (1920 × 945 and 1024 × 1366)
- Layout: two-column overview with the 48 px overlap; 4 zone cards in a row; 2 locality cards; validator full width.
- Visibility: desktop map only. Sizing: see section 5.
### Tablet (820 × 1180)
- Layout: overview in one column, text above the map; horizontal map; zone cards 2 × 2; localities 2 columns; validator form keeps two columns (`1fr auto`, as the 680 rule does not apply).
### Mobile Landscape (844 × 414)
- Same as tablet (width 844 > 767): one-column overview, horizontal map, 2 × 2 cards.
### Mobile Portrait (390 × 844)
- Layout: one column; vertical map (350 × 759); zone cards one per row; validator inner padding 24 / 18 px, form and result grids one column, button full width.
- Defect (OBSERVED): the locality cards stay in two columns of 163 px at 390 because the rule `@media (max-width: 600px) { .sm-zone-localities { grid-template-columns: 1fr } }` targets the wrapper (a flex container), not `.sm-zone-localities-grid`.
- Evidence state: OBSERVED
- Evidence references: measurements in section 5.

## 10. Interactive Behavior and States
- Trigger: form submit (button or Enter) with a 5-digit CP; fetch `GET <data-endpoint><cp>` (`https://staging.serviciomunguia.com/wp-json/servicio-munguia/v1/coverage/`), script `plugins/servicio-munguia-cobertura/assets/js/sm-coverage-validator.js`. The behavior (states, texts, selects, events `sm:coverage-found`, `sm:coverage-selected`, `sm:coverage-custom-quote`) was verified in the earlier source analysis of the plugin; it is not re-derived from the page here.
- Default state: input empty, status empty, result `hidden`.
- Hover: validator button darkens to `#111eaa` and rises 1 px; input and selects get a focus ring (`0 0 0 3px rgba(26,42,211,.16)`). Cards: NO hover rule found for zone or locality cards (the computed transition is the default `all 0s`).
- Focus: input and selects as above; button `outline 3px rgba(26,42,211,.28)`, offset 3 px.
- Disabled (loading): submit `opacity .7`, `cursor: wait`. Invalid: `aria-invalid="true"` → red border and ring.
- Status colors by `data-state`: success green, notice amber, error red.
- Result variants: `sm-zone-result--covered` (green tint) and `sm-zone-result--custom` (amber tint).
- Motion: transitions 0.2 s on input, select and button, disabled under `prefers-reduced-motion`.
- Keyboard: native form; `inputmode="numeric"`, `autocomplete="postal-code"`, `maxlength="5"`, `pattern="[0-9]{5}"`.
- Evidence state: OBSERVED (CSS and markup); behavior texts OBSERVED in the earlier plugin source reading.

## 11. Accessibility Observations
- Heading structure: two H2 in one section (the section title and the validator title), H3 and H4 as in section 3. OBSERVED.
- Landmarks: none added; the validator is a nested `<section>` with no accessible name.
- Names: label `Código postal` bound to the input by `for`; input `aria-describedby` points to the status paragraph; status `role="status"` + `aria-live="polite"`.
- Alt text: present on the three images. Images are visible one at a time through `display: none` on the others.
- Contrast: validator muted text `#60646c` on white; site secondary text `#526078` on white. Ratios were NOT computed.
- Motion: reduced-motion respected for the validator transitions only.
- Evidence state: OBSERVED

## 12. SEO-Relevant Static Content
- Static heading and body content: all of section 3 except the validator results exist as static HTML in the rendered page. The three images' real `src` is in `data-src` (Bricks lazy), so a crawler that does not run JavaScript sees placeholders; the new build must emit real `src`/`srcset`.
- Links: none. Metadata: not applicable to the section.
- JavaScript dependency: only the validator.
- Evidence state: OBSERVED

## 13. Technical Implementation Observations
- Builder: Bricks (ids `brxe-*`, class `bricks-lazy-hidden` on 19 elements). The section CSS is custom (`sm-zone*`), partly in the Bricks stylesheet and partly in the plugin.
- Defects of the reference (OBSERVED, to be decided by the PM, section 16): (a) the validator repeats the section's eyebrow, H2 and intro (two H2); (b) the validator uses its own hard-coded palette (`#111`, `#60646c`, `#d9dce5`) instead of the site tokens; (c) the localities mobile rule targets the wrong selector; (d) `.sm-zone-subtitle` is declared twice; (e) the validator title H2 takes the theme size (33.6 px) larger than the section H2 at 390 (21.25 px).
- Evidence state: OBSERVED

## 14. Dependencies
- Fonts: Inter (headings), Open Sans (body), as in the rest of the site.
- Images: three WebP maps (section 8). Icons: none. Scripts: `sm-coverage-validator.js` (plugin). Plugins: `servicio-munguia-cobertura`.
- External services: the coverage endpoint. In the new architecture it is the Worker `GET /api/coverage/:cp` (M05-01-CV-01 and CV-02, committed, not deployed).
- Evidence state: OBSERVED

## 15. Unknowns and Ambiguities
1. Item: visual content of the three map images. State: UNKNOWN. Why unresolved: not inspected. Reconstruction critical: NO. Required: PM confirmation that the maps are transferred unchanged.
2. Item: SHA-256 and pixel dimensions of the 15 image files. State: UNKNOWN. Reconstruction critical: NO. Required: integrity record created at transfer (as in Phase 04).
3. Item: contrast ratios of the validator palette. State: UNKNOWN. Critical: NO. Required: audit at G-1 or in the redesigned panel.
4. Item: scroll offset for `#cobertura` under the Smart Header. State: UNKNOWN. Critical: NO. Required: same `scroll-margin-top` approach as `#servicios` (PM decision, section 16).

## 16. PM-Approved Deviations and Pending Decisions
PM APPROVED (recorded in earlier decisions and in chat; PD references where they exist):
- Zone travel times: Zona 1 = 60, Zona 2 = 75, Zona 3 = 130, Zona 4 = 200 minutes, corrected everywhere on the page, replacing the observed ranges 40–60 / 60–90 / 90–180 / más de 180 (PD-63).
- Extreme postal codes (Zona 1 ≥ 30 km, Zona 4 ≥ 130 km) are quoted separately (`custom_quote`) (PD-63).
- Results panel redesigned per the "Servicio Munguía Design System" and the approved mockup (the map view, the static section and the four zone cards stay as observed).
- The validator asks only for the CP and then only what is missing; the result feeds Contacto (prefill) through the `sm:coverage-*` events.
- New texts of the mockup approved by the PM in chat.

Pending PM decisions for the scope freeze (recommended option first; none is approved until recorded):
1. Duplicate heading block of the validator (eyebrow `Zona de servicio`, second H2, repeated intro): (A) keep a single H2 for the whole section and demote or remove the validator header (recommended, one H2 per section); (B) keep as observed.
2. Localities grid at ≤ 600 px: (A) one column, as the CSS intended (recommended); (B) keep the observed two narrow columns.
3. Exact text of the zone-card time lines with the new averages (for example `Tiempo promedio de traslado: aprox. 60 minutos`): the PM must approve the wording.
4. Section anchors: `id="cobertura"` plus the same `scroll-margin-top` approach as `#servicios` (recommended); resolves the `#cobertura` part of backlog item 49.
5. Images: transfer the 15 WebP variants to `src/assets/images/coverage/` with an integrity record and native `loading="lazy"`, `width`, `height`, `srcset`, `sizes` (recommended).
6. Zone-card hover: none observed; keep none (recommended) or reuse the Servicios card lift.

## 17. Evidence References
- Reference URL: `https://staging.serviciomunguia.com/inicio-bricks/#cobertura`, read 2026-12-19.
- Screenshots: none taken in this extraction (measurements are DOM and computed style).
- Viewports: the five of section 1.
- DOM observations: `outerHTML` of `#cobertura`; `querySelectorAll` of headings, ARIA attributes, links and buttons.
- Computed-style observations: `getComputedStyle` and `getBoundingClientRect` per viewport; `:root` custom properties.
- Asset references: 15 `HEAD` requests (status, `Content-Length`, `Content-Type`).
- PM specifications: PD-62, PD-63, PD-64, and the chat decisions listed in section 16.

## 18. Reconstruction Readiness
- Critical UNKNOWN values present: NO
- Result: READY FOR RECONSTRUCTION
- Blocking items: none. The items of section 16 are decisions to freeze before the implementation task (they change what is built, not whether it can be built).
- PM approval required: yes, the six decisions of section 16 and the wording of the zone-card times.
- Notes: the validator behavior and the backend contract come from the plugin analysis and the committed Worker, not from this page.
