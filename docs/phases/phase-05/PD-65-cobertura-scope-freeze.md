# PD-65 — Zonas de cobertura: scope freeze of the PM decisions (M05-02)

Date: 2026-12-20
Decision owner: Product Manager (Julian Cely)
Source: `docs/reference-extraction/COBERTURA-EXTRACTION.md` (commit 6fd5a09), sections 15 and 16.

## Decisions (PM APPROVED)

1. **Headings.** One H2 for the whole section ("Consulta la cobertura en tu domicilio"). The validator block drops its own eyebrow ("Zona de servicio"), its second H2 and its repeated introduction; it keeps the field label, the input, the button, the status line, the result area and the fee/time notice.
2. **Localities at 600 px or less.** One column (the reference CSS rule targeted the wrong selector; the intended behavior is adopted).
3. **Zone-card time line.** The wording is "Tiempo promedio de traslado: aprox. N minutos" with N = 60, 75, 130 and 200 for Zonas 1 to 4 (PD-63 values), replacing the observed ranges. The second meta line ("Disponibilidad confirmada por código postal") and all other card texts stay as observed.
4. **Anchor.** `id="cobertura"` with a responsive `scroll-margin-top` matching the Smart Header geometry, as done for `#servicios`. This resolves the `#cobertura` part of backlog item 49; `#marcas`, `#contacto` and `#agendar-diagnostico` stay open.
5. **Images.** The 15 WebP variants of the three maps are transferred to `src/assets/images/coverage/` with an integrity record (name, bytes, SHA-256, dimensions) and rendered with real `src`, `srcset`, `sizes`, `width`, `height` and native `loading="lazy"`.
6. **Hover.** Zone and locality cards have no hover effect, as observed.

## Carried over from earlier decisions (unchanged)

PD-63 (times, extreme postal codes as `custom_quote`); the results panel is redesigned per the "Servicio Munguía Design System" and the approved mockup, with the map view, the static section and the four zone cards kept; the validator asks only for the postal code and then only what is missing; `sm:coverage-found`, `sm:coverage-selected` and `sm:coverage-custom-quote` are kept; the new texts of the mockup are approved.

## Not authorized by this record

Any implementation. The task for OpenCode (spec, contract, approval with SHA-256) and its authorization are a later record. Prerequisite: the mockup is updated to the PD-63 times, to the single-H2 layout and to the extreme-postal-code state before the spec is written. No deployment.
