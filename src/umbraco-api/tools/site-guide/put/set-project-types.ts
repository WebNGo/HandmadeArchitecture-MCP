import { z } from "zod";
import { withStandardDecorators, createToolResult, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { chainCms } from "../../../cms-chain.js";
import { resolvePageCulture } from "../../content/helpers/resolve-page-culture.js";
import { PROJECT_TYPE_ALIAS } from "../helpers/project-types.js";

const inputSchema = {
  id: z.guid().describe("The project page"),
  types: z.array(z.string()).describe("All the types the project should have (replaces the current ones)"),
  newTypes: z.array(z.string()).optional().describe("Which of them do not exist yet. Only after the editor agreed to create them."),
  culture: z.string().optional().describe("Language of the types; defaults to the site's default language"),
};

const outputSchema = z.object({ message: z.string(), id: z.string() });

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "set-project-types",
  description: "Set the types (tipoDeProyecto) of a project and save it as a draft. Existing spellings are reused; a type that does not exist is refused unless it is also in newTypes. Call list-project-types first.",
  inputSchema,
  outputSchema,
  slices: ["update"],
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  chainedDeps: ["get-document-by-id", "get-document-type-by-id", "get-language", "update-document-properties"],
  handler: async ({ id, types, newTypes, culture }) => {
    const document = await chainCms("get-document-by-id", { id });
    if (!document.ok) return document.errorResult;

    const language = await resolvePageCulture(document.data.documentType.id, culture);
    if (!language.ok) return language.errorResult;

    const update = await chainCms(
      "update-document-properties",
      { id, properties: [{ alias: PROJECT_TYPE_ALIAS, value: types, culture: language.culture, segment: null }] },
      { newProjectTypes: newTypes },
    );
    if (!update.ok) return update.errorResult;

    return createToolResult({ message: "Saved the project types as a draft (not published)", id });
  },
};

export default withStandardDecorators(tool);
