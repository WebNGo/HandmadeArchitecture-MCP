import { z } from "zod";
import { withStandardDecorators, createToolResult, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { fetchModuleGuide } from "../helpers/module-guide-api.js";

const inputSchema = {
  pageTypeId: z.guid().optional().describe("Only list the modules this page type accepts (id from list-document-types)"),
};

const outputSchema = z.object({
  siteGuide: z.string().describe("How pages are built on this site and which module to use when (Markdown, Spanish)"),
  modules: z.array(z.object({ alias: z.string(), name: z.string(), summary: z.string() })),
});

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "get-site-guide",
  description: "Read this FIRST, before creating a page, adding or choosing page content, or changing SEO or site-wide settings. Returns this website's guide (page types, rules, which module to use when, how SEO and global settings work) and the list of modules with what each one is for. A module is a section of a page. Then call get-module-guide for each module you plan to use.",
  inputSchema,
  outputSchema,
  slices: ["read"],
  annotations: { readOnlyHint: true },
  handler: async ({ pageTypeId }) => {
    const result = await fetchModuleGuide(pageTypeId);
    if (!result.ok) return result.errorResult;
    const { siteGuide, modules } = result.guide;
    return createToolResult({
      siteGuide,
      modules: modules.map(({ alias, name, summary }) => ({ alias, name, summary })),
    });
  },
};

export default withStandardDecorators(tool);
