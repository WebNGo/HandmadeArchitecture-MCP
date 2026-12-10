import { describe, it, expect } from "@jest/globals";
import { matchProjectTypes, guardProjectTypes } from "../helpers/project-types.js";

const existing = [
  { name: "Rehabilitación", culture: "es", projects: 3 },
  { name: "rehabilitacion", culture: "es", projects: 1 },
  { name: "Obra pública", culture: "es", projects: 1 },
  { name: "Housing", culture: "en-US", projects: 1 },
];

describe("matchProjectTypes", () => {
  it("reuses the most used spelling and drops repeats", () => {
    const match = matchProjectTypes(["REHABILITACION", "rehabilitación", "obra publica"], "es", existing);

    expect(match.names).toEqual(["Rehabilitación", "Obra pública"]);
    expect(match.unknown).toEqual([]);
  });

  it("reports a type nobody has used, within the language", () => {
    expect(matchProjectTypes(["Housing"], "es", existing).unknown).toEqual(["Housing"]);
    expect(matchProjectTypes("Museo, Obra pública", "es", existing).unknown).toEqual(["Museo"]);
  });

  it("accepts a new type that is named as new", () => {
    expect(matchProjectTypes(["Museo"], "es", existing, ["museo"])).toMatchObject({ names: ["Museo"], unknown: [] });
  });
});

describe("guardProjectTypes", () => {
  it("leaves writes without project types untouched, without asking the site", async () => {
    const args = { id: "x", properties: [{ alias: "title", value: "a" }] };

    expect(await guardProjectTypes(args)).toEqual({ ok: true, args });
  });
});
