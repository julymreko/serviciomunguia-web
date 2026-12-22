// Unit tests for the pure booking validation module (M05-08-AG-01, PD-77).
import { describe, expect, it } from "vitest";
import {
  COUNTRIES,
  formatPhone,
  getCountry,
  MESSAGES,
  phonePlaceholder,
  stripDialPrefix,
  toE164,
  validateField,
} from "../src/assets/js/booking-validation.js";

describe("country table", () => {
  it("has the 81 provisional countries from countries.json", () => {
    expect(COUNTRIES).toHaveLength(81);
    expect(COUNTRIES.find((c) => c.iso === "MX")).toMatchObject({
      dial: 52,
      digits: 10,
      region: "americas",
    });
    expect(COUNTRIES.find((c) => c.iso === "ES")).toMatchObject({
      dial: 34,
      digits: 9,
      region: "europe",
    });
  });

  it("falls back to México for an unknown ISO", () => {
    expect(getCountry("XX").iso).toBe("MX");
  });
});

describe("name", () => {
  it.each(["Ana Pérez", "María-José O'Brien"])("accepts %s", (value) => {
    expect(validateField("name", value)).toBe("");
  });

  it.each(["A", "1Ana", "Ana2", "a".repeat(81)])("rejects %s", (value) => {
    expect(validateField("name", value)).toBe(MESSAGES.name);
  });

  it("rejects links", () => {
    expect(validateField("name", "ana.com")).toBe(MESSAGES.noLinks);
  });

  it("requires a value", () => {
    expect(validateField("name", "")).toBe(MESSAGES.required);
  });
});

describe("email", () => {
  it("accepts a valid address", () => {
    expect(validateField("email", "nombre@empresa.com")).toBe("");
  });

  it.each(["ana@example", "ana example.com", "ana@", "@example.com"])(
    "rejects %s",
    (value) => {
      expect(validateField("email", value)).toBe(MESSAGES.email);
    }
  );

  it("rejects over 120 characters", () => {
    expect(validateField("email", `${"a".repeat(120)}@b.com`)).toBe(MESSAGES.email);
  });
});

describe("link rule", () => {
  it.each(["http://x", "www.x", "ejemplo.com", "a.mx"])(
    "rejects %s in street/references/brand_other/issue",
    (value) => {
      expect(validateField("street", value)).toBe(MESSAGES.noLinks);
      expect(validateField("references", value)).toBe(MESSAGES.noLinks);
      expect(validateField("brand_other", value, { brand: "Otra" })).toBe(
        MESSAGES.noLinks
      );
      expect(validateField("issue", value)).toBe(MESSAGES.noLinks);
    }
  );
});

describe("postal code", () => {
  it("accepts exactly 5 digits", () => {
    expect(validateField("postal_code", "03100")).toBe("");
  });

  it.each(["1234", "123456", "abcde"])("rejects %s", (value) => {
    expect(validateField("postal_code", value)).toBe(MESSAGES.cp);
  });
});

describe("phone", () => {
  it("accepts a 10-digit MX number", () => {
    expect(validateField("phone", "5512345678", { phone_country: "MX" })).toBe("");
  });

  it("accepts a 9-digit ES number", () => {
    expect(validateField("phone", "612345678", { phone_country: "ES" })).toBe("");
  });

  it("rejects a wrong length", () => {
    expect(validateField("phone", "551234567", { phone_country: "MX" })).toBe(
      "El número debe tener 10 dígitos."
    );
    expect(validateField("phone", "61234567", { phone_country: "ES" })).toBe(
      "El número debe tener 9 dígitos."
    );
  });

  it("strips non-digits before checking length", () => {
    expect(validateField("phone", "55 1234 5678", { phone_country: "MX" })).toBe("");
  });
});

describe("phone formatting", () => {
  it("formats MX as two/three groups", () => {
    expect(formatPhone("5512345678", "MX")).toBe("55 1234 5678");
  });

  it("formats US (NANP)", () => {
    expect(formatPhone("5551234567", "US")).toBe("(555) 123-4567");
  });

  it("formats ES in triplets", () => {
    expect(formatPhone("612345678", "ES")).toBe("612 345 678");
  });

  it("strips non-digits and never cuts excess digits", () => {
    expect(formatPhone("55a12345678999", "MX")).toBe("5512345678999");
  });
});

describe("phone numbers are never cut", () => {
  it("removes a leading dial code when the remainder is the exact length (MX)", () => {
    expect(formatPhone("524521284165", "MX")).toBe("45 2128 4165");
  });

  it("keeps excess digits ungrouped and fails validation (MX)", () => {
    expect(formatPhone("5214521284165", "MX")).toBe("5214521284165");
    expect(
      validateField("phone", "5214521284165", { phone_country: "MX" })
    ).toBe("El número debe tener 10 dígitos.");
  });

  it("strips '+52' first and formats (MX)", () => {
    expect(formatPhone(stripDialPrefix("+52 55 1590 8025", "MX"), "MX")).toBe(
      "55 1590 8025"
    );
  });

  it("keeps a foreign dial code and fails (MX)", () => {
    expect(formatPhone("+34 612 345 678", "MX")).toBe("34612345678");
    expect(
      validateField("phone", "+34 612 345 678", { phone_country: "MX" })
    ).toBe("El número debe tener 10 dígitos.");
  });

  it("removes the ES dial code (ES)", () => {
    expect(formatPhone("34612345678", "ES")).toBe("612 345 678");
  });

  it("removes the NANP +1 (US)", () => {
    expect(formatPhone("15551234567", "US")).toBe("(555) 123-4567");
  });

  it("keeps a 10-digit MX number starting with 52 unchanged", () => {
    expect(formatPhone("5245128416", "MX")).toBe("52 4512 8416");
  });
});

describe("E.164", () => {
  it("derives E.164 for MX", () => {
    expect(toE164("MX", "5512345678")).toBe("+525512345678");
  });

  it("derives E.164 for ES", () => {
    expect(toE164("ES", "612345678")).toBe("+34612345678");
  });
});

describe("stripDialPrefix", () => {
  it("removes the MX dial prefix with spaces", () => {
    expect(stripDialPrefix("+52 55 1590 8025", "MX")).toBe("55 1590 8025");
  });

  it("removes the MX dial prefix without spaces", () => {
    expect(stripDialPrefix("+525515908025", "MX")).toBe("5515908025");
  });

  it("leaves a number without '+' unchanged", () => {
    expect(stripDialPrefix("55 1590 8025", "MX")).toBe("55 1590 8025");
  });

  it("leaves another country's dial code unchanged", () => {
    expect(stripDialPrefix("+34 612 345 678", "MX")).toBe("+34 612 345 678");
  });

  it("removes the NANP +1 prefix", () => {
    expect(stripDialPrefix("+1 555 123 4567", "US")).toBe("555 123 4567");
  });
});

describe("phonePlaceholder", () => {
  it("returns the NANP placeholder for dial code 1", () => {
    expect(phonePlaceholder("US")).toBe("(555) 123-4567");
  });

  it("returns the MX placeholder", () => {
    expect(phonePlaceholder("MX")).toBe("55 1234 5678");
  });

  it("formats any other country from the digits", () => {
    expect(phonePlaceholder("ES")).toBe("123 456 789");
  });
});

describe("exterior number", () => {
  it("enforces max 10", () => {
    expect(validateField("exterior_number", "12345678901")).toBe(
      "Máximo 10 caracteres."
    );
    expect(validateField("exterior_number", "1234567890")).toBe("");
  });

  it("is required", () => {
    expect(validateField("exterior_number", "")).toBe(MESSAGES.required);
  });
});

describe("issue", () => {
  it("enforces max 1000", () => {
    expect(validateField("issue", "x".repeat(1001))).toBe(
      "Máximo 1000 caracteres."
    );
    expect(validateField("issue", "x".repeat(1000))).toBe("");
  });
});

describe("brand_other", () => {
  it("is ignored when a listed brand is chosen", () => {
    expect(validateField("brand_other", "", { brand: "LG" })).toBe("");
  });

  it("enforces 2–40 characters when Otra is chosen", () => {
    expect(validateField("brand_other", "A", { brand: "Otra" })).toBe(
      MESSAGES.brandOtherShort
    );
    expect(validateField("brand_other", "AB", { brand: "Otra" })).toBe("");
    expect(validateField("brand_other", "x".repeat(41), { brand: "Otra" })).toBe(
      "Máximo 40 caracteres."
    );
  });

  it("is required when Otra is chosen and empty", () => {
    expect(validateField("brand_other", "", { brand: "Otra" })).toBe(
      MESSAGES.required
    );
  });
});

describe("privacy", () => {
  it("rejects when unchecked", () => {
    expect(validateField("privacy_accepted", false)).toBe(MESSAGES.privacy);
  });

  it("accepts when checked", () => {
    expect(validateField("privacy_accepted", true)).toBe("");
  });
});
