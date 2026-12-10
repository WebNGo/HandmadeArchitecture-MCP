import { z } from "zod";
import { withStandardDecorators, createToolResult, createToolResultError, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { fetchModuleGuide, type ModuleField } from "../helpers/module-guide-api.js";
import { describeFormat } from "../helpers/module-values.js";

const inputSchema = {
  alias: z.string().describe("Module alias, as listed by get-site-guide"),
};

const fieldSchema = z.object({ alias: z.string(), required: z.boolean(), format: z.string() });

const outputSchema = z.object({
  alias: z.string(),
  name: z.string(),
  contentTypeKey: z.string().describe("Element type id, for add-blocklist-block"),
  guide: z.string().describe("What the module is for, when to use it and what every field means (Markdown, Spanish)"),
  fields: z.array(fieldSchema.extend({ itemFields: z.array(fieldSchema).optional() })).describe("The fields as the site defines them now, with what to send to create-page-from-modules"),
});

const toField = (field: ModuleField) => ({
  alias: field.alias,
  required: field.mandatory,
  format: describeFormat(field.editorAlias) ?? `raw ${field.editorAlias} value`,
});

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "get-module-guide",
  description: "Explain one module of this website: when to use it, what each field means, which fields are required and what value to send for each. Call it before filling a module.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: { readOnlyHint: true },
  handler: async ({ alias }) => {
    const result = await fetchModuleGuide();
    if (!result.ok) return result.errorResult;
    const module = result.guide.modules.find((m) => m.alias === alias);
    if (!module) {
      return createToolResultError({
        status: 404,
        title: "Unknown module",
        detail: `There is no module "${alias}". Available: ${result.guide.modules.map((m) => m.alias).join(", ")}.`,
      });
    }
    return createToolResult({
      alias: module.alias,
      name: module.name,
      contentTypeKey: module.id,
      guide: module.guide,
      fields: module.fields.map((field) => ({
        ...toField(field),
        ...(field.item ? { itemFields: field.item.fields.map(toField) } : {}),
      })),
    });
  },
};

export default withStandardDecorators(tool);
