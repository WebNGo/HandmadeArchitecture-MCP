import { describe, it, expect } from "@jest/globals";
import { buildModulesValue } from "../helpers/module-values.js";
import type { SiteModule } from "../helpers/module-guide-api.js";

const field = (alias: string, editorAlias: string, mandatory = false) => ({ alias, editorAlias: `Umbraco.${editorAlias}`, mandatory });
const common = [field("isActive", "TrueFalse"), field("anclaPersonalizada", "TextBox")];
const MEDIA = "11111111-1111-4111-8111-111111111111";

const modules: SiteModule[] = [
  {
    id: "text-type", alias: "text", name: "Text", summary: "", guide: "",
    fields: [...common, field("body", "RichText", true), field("image", "MediaPicker3"), field("link", "MultiUrlPicker")],
  },
  {
    id: "timeline-type", alias: "timeline", name: "Timeline", summary: "", guide: "",
    fields: [...common, { ...field("events", "BlockList", true), item: { id: "event-type", alias: "event", fields: [field("date", "DateOnly", true)] } }],
  },
];

const errorsOf = (...input: Parameters<typeof buildModulesValue>[0]) => {
  const result = buildModulesValue(input, modules);
  return result.ok ? [] : result.errors;
};

const valuesOf = (result: ReturnType<typeof buildModulesValue>, index = 0) => {
  if (!result.ok) throw new Error(result.errors.join(", "));
  return Object.fromEntries((result.value.contentData[index].values as { alias: string; value: any }[]).map((v) => [v.alias, v.value]));
};

describe("buildModulesValue", () => {
  it("converts plain values and keeps the module order", () => {
    const result = buildModulesValue(
      [
        { alias: "text", values: { body: "<p>Hi</p>", image: MEDIA, link: { url: "#galeria", text: "Gallery" } } },
        { alias: "timeline", values: { events: [{ date: "2024-05-01" }] } },
      ],
      modules,
    );

    const text = valuesOf(result);
    expect(text.body).toEqual({ markup: "<p>Hi</p>", blocks: null });
    expect(text.image[0].mediaKey).toBe(MEDIA);
    expect(text.link).toEqual([{ type: "external", url: "#galeria", name: "Gallery", target: null }]);
    expect(valuesOf(result, 1).events.contentData[0].contentTypeKey).toBe("event-type");
    if (!result.ok) return;
    expect(result.value.contentData.map((b) => b.contentTypeKey)).toEqual(["text-type", "timeline-type"]);
    expect(result.value.layout["Umbraco.BlockList"].map((l) => l.contentKey)).toEqual(result.value.contentData.map((b) => b.key));
    expect(result.value.expose).toHaveLength(2);
  });

  it("makes a module visible unless told otherwise", () => {
    expect(valuesOf(buildModulesValue([{ alias: "text", values: { body: "a" } }], modules)).isActive).toBe(true);
    expect(valuesOf(buildModulesValue([{ alias: "text", values: { body: "a", isActive: false } }], modules)).isActive).toBe(false);
  });

  it("reports every problem at once", () => {
    const errors = errorsOf(
      { alias: "nope" },
      { alias: "text", values: { image: "photo.jpg", titel: "x" } },
      { alias: "timeline", values: { events: [{ date: "May 2024" }, {}] } },
    );

    expect(errors).toEqual([
      expect.stringContaining('modules[0]: unknown module "nope"'),
      expect.stringContaining("modules[1].titel: unknown field"),
      "modules[1].body: required",
      "modules[1].image: must be the id of a media item",
      'modules[2].events[0].date: must be a date "YYYY-MM-DD"',
      "modules[2].events[1].date: required",
    ]);
  });

  it("rejects the same anchor twice", () => {
    const module = { alias: "text", values: { body: "a", anclaPersonalizada: "intro" } };

    expect(errorsOf(module, module)).toEqual([expect.stringContaining('"intro" is already used')]);
  });
});
