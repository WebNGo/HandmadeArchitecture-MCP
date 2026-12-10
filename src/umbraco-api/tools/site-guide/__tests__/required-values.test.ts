import { describe, it, expect } from "@jest/globals";
import { missingRequiredValues } from "../helpers/required-values.js";

const properties = [
  { alias: "imagenPrincipal", validation: { mandatory: true } },
  { alias: "textoEtiqueta", validation: { mandatory: false } },
];

describe("missingRequiredValues", () => {
  it("reports a mandatory property that is absent or empty", () => {
    expect(missingRequiredValues(properties)).toEqual(["imagenPrincipal"]);
    expect(missingRequiredValues(properties, [{ alias: "imagenPrincipal", value: [] }])).toEqual(["imagenPrincipal"]);
  });

  it("accepts a filled one and ignores optional properties", () => {
    expect(missingRequiredValues(properties, [{ alias: "imagenPrincipal", value: [{ mediaKey: "x" }] }])).toEqual([]);
  });
});
