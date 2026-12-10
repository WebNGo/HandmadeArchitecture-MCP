/**
 * Turns the plain values an assistant writes (an HTML string, a media id, a
 * link) into the block list value Umbraco stores. Every problem is collected so
 * the assistant can fix them all at once, before anything is saved.
 */
import type { ModuleField, SiteModule } from "./module-guide-api.js";

export interface ModuleInput {
  alias: string;
  values?: Record<string, unknown>;
}

const GUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

/** What to send for a field, in words. Undefined for editors passed through as they are. */
export function describeFormat(editorAlias: string): string | undefined {
  switch (editorAlias) {
    case "Umbraco.TextBox":
    case "Umbraco.TextArea":
      return "text";
    case "Umbraco.RichText":
      return "HTML string";
    case "Umbraco.TrueFalse":
      return "true or false";
    case "Umbraco.DateOnly":
      return 'date "YYYY-MM-DD"';
    case "Umbraco.MediaPicker3":
      return "id of a media item (image or folder, as the guide says)";
    case "Umbraco.MultiNodeTreePicker":
      return "array of page ids";
    case "Umbraco.MultiUrlPicker":
      return '{ "text": "...", "url": "https://... or #anchor" } or { "text": "...", "pageId": "..." }, optional "newTab": true';
    case "Umbraco.BlockList":
      return "array of objects, one per item, with the item fields";
    default:
      return undefined;
  }
}

type Converted = { value: unknown } | { error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

function convertLink(raw: unknown): Converted {
  const links = Array.isArray(raw) ? raw : [raw];
  const value: Record<string, unknown>[] = [];
  for (const link of links) {
    if (!isRecord(link)) return { error: "must be an object with url or pageId" };
    const { url, pageId, text, newTab } = link;
    const target = newTab === true ? "_blank" : null;
    const name = typeof text === "string" ? text : "";
    if (typeof pageId === "string" && GUID.test(pageId)) value.push({ type: "document", unique: pageId, name, target });
    else if (typeof url === "string" && url.length > 0) value.push({ type: "external", url, name, target });
    else return { error: "needs a url or a pageId" };
  }
  return { value };
}

function convert(field: ModuleField, raw: unknown, path: string, errors: string[]): Converted {
  switch (field.editorAlias) {
    case "Umbraco.TextBox":
    case "Umbraco.TextArea":
      return typeof raw === "string" ? { value: raw } : { error: "must be text" };
    case "Umbraco.RichText":
      return typeof raw === "string" ? { value: { markup: raw, blocks: null } } : { error: "must be an HTML string" };
    case "Umbraco.TrueFalse":
      return typeof raw === "boolean" ? { value: raw } : { error: "must be true or false" };
    case "Umbraco.DateOnly":
      return typeof raw === "string" && DATE.test(raw) && !Number.isNaN(Date.parse(raw))
        ? { value: { date: raw, timeZone: null } }
        : { error: 'must be a date "YYYY-MM-DD"' };
    case "Umbraco.MediaPicker3":
      return typeof raw === "string" && GUID.test(raw)
        ? { value: [{ key: crypto.randomUUID(), mediaKey: raw }] }
        : { error: "must be the id of a media item" };
    case "Umbraco.MultiNodeTreePicker":
      return Array.isArray(raw) && raw.every((id) => typeof id === "string" && GUID.test(id))
        ? { value: raw.map((id) => ({ type: "document", unique: id })) }
        : { error: "must be an array of page ids" };
    case "Umbraco.MultiUrlPicker":
      return convertLink(raw);
    case "Umbraco.BlockList": {
      const item = field.item;
      if (!item) return { value: raw };
      if (!Array.isArray(raw) || !raw.every(isRecord)) return { error: "must be an array of objects" };
      const blocks = raw.map((values, index) => ({
        contentTypeKey: item.id,
        values: convertValues(item.fields, values, `${path}[${index}]`, errors),
      }));
      return { value: toBlockList(blocks) };
    }
    default:
      return { value: raw };
  }
}

const isEmpty = (value: unknown) => value === undefined || value === null || value === "" || (Array.isArray(value) && value.length === 0);

function convertValues(fields: ModuleField[], values: Record<string, unknown>, path: string, errors: string[]) {
  const known = new Set(fields.map((f) => f.alias));
  for (const alias of Object.keys(values)) {
    if (!known.has(alias)) errors.push(`${path}.${alias}: unknown field. Available: ${[...known].join(", ")}`);
  }

  const result: { alias: string; editorAlias: string; value: unknown; culture: null; segment: null }[] = [];
  for (const field of fields) {
    const raw = values[field.alias];
    if (isEmpty(raw)) {
      if (field.mandatory) errors.push(`${path}.${field.alias}: required`);
      continue;
    }
    const converted = convert(field, raw, `${path}.${field.alias}`, errors);
    if ("error" in converted) errors.push(`${path}.${field.alias}: ${converted.error}`);
    else result.push({ alias: field.alias, editorAlias: field.editorAlias, value: converted.value, culture: null, segment: null });
  }
  return result;
}

function toBlockList(blocks: { contentTypeKey: string; values: unknown[] }[]) {
  const contentData = blocks.map((block) => ({ key: crypto.randomUUID(), ...block }));
  return {
    layout: { "Umbraco.BlockList": contentData.map(({ key }) => ({ contentKey: key })) },
    contentData,
    settingsData: [],
    expose: contentData.map(({ key }) => ({ contentKey: key, culture: null, segment: null })),
  };
}

export type BuildModulesResult = { ok: true; value: ReturnType<typeof toBlockList> } | { ok: false; errors: string[] };

/** Builds the value of the page's modules property, in the order given. */
export function buildModulesValue(modules: ModuleInput[], available: SiteModule[]): BuildModulesResult {
  const errors: string[] = [];
  const anchors = new Set<string>();

  const blocks = modules.map((input, index) => {
    const path = `modules[${index}]`;
    const module = available.find((m) => m.alias === input.alias);
    if (!module) {
      errors.push(`${path}: unknown module "${input.alias}". Available: ${available.map((m) => m.alias).join(", ")}`);
      return { contentTypeKey: "", values: [] };
    }

    const anchor = input.values?.anclaPersonalizada;
    if (typeof anchor === "string" && anchor !== "") {
      if (anchors.has(anchor)) errors.push(`${path}.anclaPersonalizada: "${anchor}" is already used on this page`);
      anchors.add(anchor);
    }

    // A block saved without isActive is hidden on the website, unlike one added in the backoffice
    const values = { isActive: true, ...input.values };
    return { contentTypeKey: module.id, values: convertValues(module.fields, values, path, errors) };
  });

  return errors.length > 0 ? { ok: false, errors } : { ok: true, value: toBlockList(blocks) };
}
