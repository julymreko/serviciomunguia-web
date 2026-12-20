# PD-67 — Remove the repeated availability line from the four zone cards (amends PD-65)

Date: 2026-12-20
Decision owner: Product Manager (Julian Cely)

## Decision

During the visual validation of the Cobertura section (PD-60 step 3) the PM observed that the line "Disponibilidad confirmada por código postal" repeats identically in the four zone cards. The PM decides to remove it from the four cards, with no replacement text.

## Amends

PD-65, decision on the zone-card meta lines: the transfer-time line (`Tiempo promedio de traslado: aprox. N minutos`, N = 60 / 75 / 130 / 200) stays. The second meta line is removed. This is an intentional deviation from the reference site, authorized by the PM.

## Rationale

The idea is already stated in each card description ("según código postal") and in the fee notice under the validator panel. No new copy is introduced.

## Scope

Executor: OpenCode, as a PM-requested change inside task M05-02-CV-01 (contract-r1 allowed files unchanged). Only `src/_includes/components/coverage.njk` is expected to change; CSS changes are allowed only if the removal leaves unused or broken rules for the zone-card meta element. Commit, push and deploy: Product Manager only.

## Unchanged

PD-60 gate G-1, PD-62, PD-63, PD-65 (all other points), PD-66, the secrets policy.
