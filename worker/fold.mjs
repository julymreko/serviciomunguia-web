// Collation fold shared by the importer (sort_key) and the Worker (type order).
// Approximates MariaDB utf8mb4_unicode_520_ci for this dataset: case- and
// accent-insensitive. NFD decomposition, combining marks removed, lowercased.
// Contract M05-01-CV-01, section C4.
export function fold(value) {
  return String(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

// Plain code-unit comparison (deterministic; no ICU/locale dependency).
export function compareStrings(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}
