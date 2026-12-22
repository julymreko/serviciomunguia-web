// "Agendar diagnóstico" booking validation (M05-08-AG-01, PD-77).
// Pure module: no DOM, no network, no storage, no events. Unit-tested by
// test/booking-validation.test.mjs. Imported by booking.js.
//
// Country table is provisional (PD-77 Decision 6): emoji flags and the
// lengths in countries.json are replaced by SVG flags + libphonenumber in
// AG-03.

export const COUNTRIES = [
  // América
  { iso: "AG", name: "Antigua y Barbuda", dial: 1, digits: 10, region: "americas" },
  { iso: "AR", name: "Argentina", dial: 54, digits: 10, region: "americas" },
  { iso: "BS", name: "Bahamas", dial: 1, digits: 10, region: "americas" },
  { iso: "BB", name: "Barbados", dial: 1, digits: 10, region: "americas" },
  { iso: "BZ", name: "Belice", dial: 501, digits: 7, region: "americas" },
  { iso: "BO", name: "Bolivia", dial: 591, digits: 8, region: "americas" },
  { iso: "BR", name: "Brasil", dial: 55, digits: 11, region: "americas" },
  { iso: "CA", name: "Canadá", dial: 1, digits: 10, region: "americas" },
  { iso: "CL", name: "Chile", dial: 56, digits: 9, region: "americas" },
  { iso: "CO", name: "Colombia", dial: 57, digits: 10, region: "americas" },
  { iso: "CR", name: "Costa Rica", dial: 506, digits: 8, region: "americas" },
  { iso: "CU", name: "Cuba", dial: 53, digits: 8, region: "americas" },
  { iso: "DM", name: "Dominica", dial: 1, digits: 10, region: "americas" },
  { iso: "EC", name: "Ecuador", dial: 593, digits: 9, region: "americas" },
  { iso: "SV", name: "El Salvador", dial: 503, digits: 8, region: "americas" },
  { iso: "US", name: "Estados Unidos", dial: 1, digits: 10, region: "americas" },
  { iso: "GD", name: "Granada", dial: 1, digits: 10, region: "americas" },
  { iso: "GT", name: "Guatemala", dial: 502, digits: 8, region: "americas" },
  { iso: "GY", name: "Guyana", dial: 592, digits: 7, region: "americas" },
  { iso: "HT", name: "Haití", dial: 509, digits: 8, region: "americas" },
  { iso: "HN", name: "Honduras", dial: 504, digits: 8, region: "americas" },
  { iso: "JM", name: "Jamaica", dial: 1, digits: 10, region: "americas" },
  { iso: "MX", name: "México", dial: 52, digits: 10, region: "americas" },
  { iso: "NI", name: "Nicaragua", dial: 505, digits: 8, region: "americas" },
  { iso: "PA", name: "Panamá", dial: 507, digits: 8, region: "americas" },
  { iso: "PY", name: "Paraguay", dial: 595, digits: 9, region: "americas" },
  { iso: "PE", name: "Perú", dial: 51, digits: 9, region: "americas" },
  { iso: "PR", name: "Puerto Rico", dial: 1, digits: 10, region: "americas" },
  { iso: "DO", name: "República Dominicana", dial: 1, digits: 10, region: "americas" },
  { iso: "KN", name: "San Cristóbal y Nieves", dial: 1, digits: 10, region: "americas" },
  { iso: "VC", name: "San Vicente y las Granadinas", dial: 1, digits: 10, region: "americas" },
  { iso: "LC", name: "Santa Lucía", dial: 1, digits: 10, region: "americas" },
  { iso: "SR", name: "Surinam", dial: 597, digits: 7, region: "americas" },
  { iso: "TT", name: "Trinidad y Tobago", dial: 1, digits: 10, region: "americas" },
  { iso: "UY", name: "Uruguay", dial: 598, digits: 8, region: "americas" },
  { iso: "VE", name: "Venezuela", dial: 58, digits: 10, region: "americas" },
  // Europa
  { iso: "DE", name: "Alemania", dial: 49, digits: 11, region: "europe" },
  { iso: "AD", name: "Andorra", dial: 376, digits: 6, region: "europe" },
  { iso: "AL", name: "Albania", dial: 355, digits: 9, region: "europe" },
  { iso: "AT", name: "Austria", dial: 43, digits: 10, region: "europe" },
  { iso: "BE", name: "Bélgica", dial: 32, digits: 9, region: "europe" },
  { iso: "BY", name: "Bielorrusia", dial: 375, digits: 9, region: "europe" },
  { iso: "BA", name: "Bosnia y Herzegovina", dial: 387, digits: 8, region: "europe" },
  { iso: "BG", name: "Bulgaria", dial: 359, digits: 9, region: "europe" },
  { iso: "CY", name: "Chipre", dial: 357, digits: 8, region: "europe" },
  { iso: "HR", name: "Croacia", dial: 385, digits: 9, region: "europe" },
  { iso: "DK", name: "Dinamarca", dial: 45, digits: 8, region: "europe" },
  { iso: "SK", name: "Eslovaquia", dial: 421, digits: 9, region: "europe" },
  { iso: "SI", name: "Eslovenia", dial: 386, digits: 8, region: "europe" },
  { iso: "ES", name: "España", dial: 34, digits: 9, region: "europe" },
  { iso: "EE", name: "Estonia", dial: 372, digits: 8, region: "europe" },
  { iso: "FI", name: "Finlandia", dial: 358, digits: 9, region: "europe" },
  { iso: "FR", name: "Francia", dial: 33, digits: 9, region: "europe" },
  { iso: "GR", name: "Grecia", dial: 30, digits: 10, region: "europe" },
  { iso: "HU", name: "Hungría", dial: 36, digits: 9, region: "europe" },
  { iso: "IE", name: "Irlanda", dial: 353, digits: 9, region: "europe" },
  { iso: "IS", name: "Islandia", dial: 354, digits: 7, region: "europe" },
  { iso: "IT", name: "Italia", dial: 39, digits: 10, region: "europe" },
  { iso: "XK", name: "Kosovo", dial: 383, digits: 8, region: "europe" },
  { iso: "LV", name: "Letonia", dial: 371, digits: 8, region: "europe" },
  { iso: "LI", name: "Liechtenstein", dial: 423, digits: 7, region: "europe" },
  { iso: "LT", name: "Lituania", dial: 370, digits: 8, region: "europe" },
  { iso: "LU", name: "Luxemburgo", dial: 352, digits: 9, region: "europe" },
  { iso: "MK", name: "Macedonia del Norte", dial: 389, digits: 8, region: "europe" },
  { iso: "MT", name: "Malta", dial: 356, digits: 8, region: "europe" },
  { iso: "MD", name: "Moldavia", dial: 373, digits: 8, region: "europe" },
  { iso: "MC", name: "Mónaco", dial: 377, digits: 8, region: "europe" },
  { iso: "ME", name: "Montenegro", dial: 382, digits: 8, region: "europe" },
  { iso: "NO", name: "Noruega", dial: 47, digits: 8, region: "europe" },
  { iso: "NL", name: "Países Bajos", dial: 31, digits: 9, region: "europe" },
  { iso: "PL", name: "Polonia", dial: 48, digits: 9, region: "europe" },
  { iso: "PT", name: "Portugal", dial: 351, digits: 9, region: "europe" },
  { iso: "GB", name: "Reino Unido", dial: 44, digits: 10, region: "europe" },
  { iso: "CZ", name: "República Checa", dial: 420, digits: 9, region: "europe" },
  { iso: "RO", name: "Rumanía", dial: 40, digits: 9, region: "europe" },
  { iso: "RU", name: "Rusia", dial: 7, digits: 10, region: "europe" },
  { iso: "SM", name: "San Marino", dial: 378, digits: 10, region: "europe" },
  { iso: "RS", name: "Serbia", dial: 381, digits: 9, region: "europe" },
  { iso: "SE", name: "Suecia", dial: 46, digits: 9, region: "europe" },
  { iso: "CH", name: "Suiza", dial: 41, digits: 9, region: "europe" },
  { iso: "UA", name: "Ucrania", dial: 380, digits: 9, region: "europe" },
];

// Approved messages (PD-77 Decision 5; "Elige un servicio."/"Elige una
// marca."/"Máximo N caracteres."/"Escribe al menos 2 caracteres." come from
// the approved prototype that PD-77 Decision 4 references).
export const MESSAGES = {
  required: "Este campo es obligatorio.",
  noLinks: "Por favor no incluyas enlaces en este campo.",
  name: "Usa solo tu nombre: letras, espacios, puntos o guiones.",
  email: "Revisa el correo, por ejemplo nombre@empresa.com.",
  cp: "El código postal debe tener 5 dígitos.",
  privacy: "Debes aceptar el aviso de privacidad para continuar.",
  service: "Elige un servicio.",
  brand: "Elige una marca.",
  brandOtherShort: "Escribe al menos 2 caracteres.",
  summary: "Revisa los campos marcados.",
};

const LINK_RE = /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|mx|io|xyz|info|ru|co)\b)/i;
const NAME_RE = /^\p{L}[\p{L} .'\-]*$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;

export function getCountry(iso) {
  return COUNTRIES.find((c) => c.iso === iso) || COUNTRIES.find((c) => c.iso === "MX");
}

export function flagEmoji(iso) {
  return String.fromCodePoint(...[...String(iso).toUpperCase()].map((ch) => 127397 + ch.charCodeAt(0)));
}

export function countryLabel(iso) {
  const country = getCountry(iso);
  return `${flagEmoji(country.iso)} ${country.name} +${country.dial}`;
}

// National number digit grouping, per country (provisional; AG-03 replaces).
function phoneGroups(country) {
  if (country.iso === "MX") return [2, 4, 4];
  if (country.iso === "ES") return [3, 3, 3];
  if (country.iso === "CO") return [3, 3, 4];
  const groups = [];
  let remaining = country.digits;
  while (remaining > 5) {
    groups.push(3);
    remaining -= 3;
  }
  groups.push(remaining);
  return groups;
}

function formatNanp(digits) {
  if (digits.length > 6) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
  }
  if (digits.length > 3) {
    return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  }
  if (digits.length) {
    return `(${digits}`;
  }
  return "";
}

function formatGrouped(digits, groups) {
  const out = [];
  let index = 0;
  for (const size of groups) {
    if (digits.length > index) {
      out.push(digits.slice(index, index + size));
    }
    index += size;
  }
  return out.join(" ");
}

// Format a national number while typing. Phone numbers are never cut: a
// leading dial code is removed only when the remainder has exactly the
// national length; excess digits are shown ungrouped and fail validation.
export function formatPhone(digits, iso = "MX") {
  const country = getCountry(iso);
  let clean = String(digits == null ? "" : digits).replace(/\D/g, "");
  const dial = String(country.dial);
  if (
    clean.length > country.digits &&
    clean.startsWith(dial) &&
    clean.length - dial.length === country.digits
  ) {
    clean = clean.slice(dial.length);
  }
  if (clean.length > country.digits) {
    return clean;
  }
  if (country.dial === 1) {
    return formatNanp(clean);
  }
  return formatGrouped(clean, phoneGroups(country));
}

// E.164, e.g. toE164("MX", "5512345678") === "+525512345678".
export function toE164(iso, digits) {
  const country = getCountry(iso);
  const clean = String(digits == null ? "" : digits).replace(/\D/g, "");
  return `+${country.dial}${clean}`;
}

// Remove the selected country's dial prefix when a number is pasted with it,
// e.g. "+52 55 1590 8025" -> "55 1590 8025" (México). A "+" with another
// country's dial code is left unchanged.
export function stripDialPrefix(value, iso = "MX") {
  const country = getCountry(iso);
  const trimmed = String(value == null ? "" : value).trim();
  const prefix = `+${country.dial}`;
  if (trimmed.startsWith(prefix)) {
    return trimmed.slice(prefix.length).trim();
  }
  return value;
}

// Placeholder shown in the phone input, per country (PD-77 Decision 6).
export function phonePlaceholder(iso = "MX") {
  const country = getCountry(iso);
  if (country.dial === 1) return "(555) 123-4567";
  if (country.iso === "MX") return "55 1234 5678";
  return formatPhone("1234567890123456".slice(0, country.digits), iso);
}

function textRule(value, required, max) {
  if (!value) {
    return required ? MESSAGES.required : "";
  }
  if (value.length > max) {
    return `Máximo ${max} caracteres.`;
  }
  if (LINK_RE.test(value)) {
    return MESSAGES.noLinks;
  }
  return "";
}

function nameRule(value) {
  if (!value) {
    return MESSAGES.required;
  }
  if (LINK_RE.test(value)) {
    return MESSAGES.noLinks;
  }
  if (value.length < 2 || value.length > 80 || !NAME_RE.test(value)) {
    return MESSAGES.name;
  }
  return "";
}

// validateField(field, value, ctx) -> error string ("" when valid).
//   field: one of the booking payload keys (see spec §Behavior 9).
//   value: raw value (string, or boolean for privacy_accepted).
//   ctx:   { brand, phone_country, privacy_accepted } for cross-field rules.
export function validateField(field, value, ctx = {}) {
  if (field === "privacy_accepted") {
    return value ? "" : MESSAGES.privacy;
  }

  const v = String(value == null ? "" : value).trim();

  switch (field) {
    case "service":
      return v ? "" : MESSAGES.service;
    case "postal_code":
      if (!v) return MESSAGES.required;
      return /^\d{5}$/.test(v) ? "" : MESSAGES.cp;
    case "state_municipality":
      return textRule(v, true, 100);
    case "colony":
      return textRule(v, true, 100);
    case "street":
      return textRule(v, true, 100);
    case "exterior_number":
      return textRule(v, true, 10);
    case "interior_number":
      return textRule(v, false, 10);
    case "references":
      return textRule(v, false, 120);
    case "brand":
      return v ? "" : MESSAGES.brand;
    case "brand_other": {
      if (ctx.brand !== "Otra") return "";
      if (!v) return MESSAGES.required;
      if (v.length < 2) return MESSAGES.brandOtherShort;
      return textRule(v, true, 40);
    }
    case "issue":
      return textRule(v, false, 1000);
    case "name":
      return nameRule(v);
    case "phone": {
      if (!v) return MESSAGES.required;
      const country = getCountry(ctx.phone_country || "MX");
      return v.replace(/\D/g, "").length === country.digits
        ? ""
        : `El número debe tener ${country.digits} dígitos.`;
    }
    case "email":
      if (!v) return MESSAGES.required;
      return v.length > 120 || !EMAIL_RE.test(v) ? MESSAGES.email : "";
    case "preferred_time":
      return "";
    default:
      return "";
  }
}
