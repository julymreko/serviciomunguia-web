// Unit tests for the booking coverage helpers (M05-10-AG-02, PD-79).
import { describe, expect, it } from "vitest";
import {
  colonyOptions,
  coverageLine,
  municipalityText,
  zoneSummary,
} from "../src/assets/js/booking-coverage.js";

const standardCoverage = {
  status: "standard_coverage",
  postal_code: "03100",
  state: { code: "CMX", name: "Ciudad de México", slug: "ciudad-de-mexico" },
  municipality: { code: "003", name: "Benito Juárez", slug: "benito-juarez" },
  zone: { key: 1, visit_fee: 200, travel_time_approx_minutes: 60 },
  settlement_types: [
    {
      code: "09",
      name: "Colonia",
      slug: "colonia",
      settlements: [
        { name: "Del Valle Centro", slug: "del-valle-centro" },
        { name: "Narvarte", slug: "narvarte" },
      ],
    },
    {
      code: "02",
      name: "Fraccionamiento",
      slug: "fraccionamiento",
      settlements: [{ name: "Del Valle Centro", slug: "del-valle-centro-f" }],
    },
  ],
};

describe("colonyOptions", () => {
  it("groups by settlement type in API order with unique index values", () => {
    const groups = colonyOptions(standardCoverage);
    expect(groups).toHaveLength(2);
    expect(groups[0].type).toBe("Colonia");
    expect(groups[1].type).toBe("Fraccionamiento");
    const values = groups.flatMap((g) => g.options.map((o) => o.value));
    expect(values).toEqual(["0", "1", "2"]);
    expect(new Set(values).size).toBe(values.length);
  });

  it("keeps repeated settlement names distinct via value and slug", () => {
    const flat = colonyOptions(standardCoverage).flatMap((g) => g.options);
    expect(flat.map((o) => o.label).filter((n) => n === "Del Valle Centro")).toHaveLength(2);
    expect(flat[0].slug).toBe("del-valle-centro");
    expect(flat[2].slug).toBe("del-valle-centro-f");
    expect(flat[0].value).not.toBe(flat[2].value);
  });

  it("handles a single type", () => {
    const coverage = {
      settlement_types: [
        {
          code: "09",
          name: "Colonia",
          slug: "colonia",
          settlements: [
            { name: "A", slug: "a" },
            { name: "B", slug: "b" },
          ],
        },
      ],
    };
    expect(colonyOptions(coverage)).toHaveLength(1);
  });

  it("handles a single settlement", () => {
    const coverage = {
      settlement_types: [
        {
          code: "09",
          name: "Colonia",
          slug: "colonia",
          settlements: [{ name: "A", slug: "a" }],
        },
      ],
    };
    const groups = colonyOptions(coverage);
    expect(groups[0].options).toHaveLength(1);
    expect(groups[0].options[0].value).toBe("0");
  });

  it("returns [] for missing settlement_types", () => {
    expect(colonyOptions(null)).toEqual([]);
    expect(colonyOptions({})).toEqual([]);
  });
});

describe("text helpers", () => {
  it("municipalityText joins state and municipality", () => {
    expect(municipalityText(standardCoverage)).toBe("Ciudad de México · Benito Juárez");
  });

  it("zoneSummary formats zone, fee and time", () => {
    expect(zoneSummary(standardCoverage.zone)).toBe("Zona 1 · $200 · Aprox. 60 min");
  });

  it("coverageLine formats zone, fee and time", () => {
    expect(coverageLine(standardCoverage.zone)).toBe("Zona 1 · visita $200 · Aprox. 60 min");
  });
});

describe("distance_km", () => {
  it("never appears in any output", () => {
    const serialized = JSON.stringify(colonyOptions(standardCoverage));
    expect(serialized).not.toContain("distance_km");
    expect(municipalityText(standardCoverage)).not.toContain("distance_km");
    expect(zoneSummary(standardCoverage.zone)).not.toContain("distance_km");
    expect(coverageLine(standardCoverage.zone)).not.toContain("distance_km");
  });
});
