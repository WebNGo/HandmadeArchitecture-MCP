import { z } from "zod";
import { withStandardDecorators, createToolResult, createToolResultError, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { fetchProjectTypes } from "../helpers/project-types.js";

const inputSchema = {};

const outputSchema = z.object({
  types: z.array(z.object({
    name: z.string(),
    culture: z.string().nullable(),
    projects: z.number().describe("How many projects carry it, drafts included"),
  })),
});

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "list-project-types",
  description: "List the project types (tipoDeProyecto tags) already used by projects, drafts included. Call it BEFORE setting the types of a project, show the editor the ones that fit and reuse them: each type is a filter on the website's project list. Prefer this to list-tags, which only sees published pages.",
  inputSchema,
  outputSchema,
  slices: ["list"],
  annotations: { readOnlyHint: true },
  handler: async () => {
    const types = await fetchProjectTypes();
    if (!types) {
      return createToolResultError({ status: 404, title: "Project types not available", detail: "The site does not provide its list of project types." });
    }
    return createToolResult({ types });
  },
};

export default withStandardDecorators(tool);
