import { z } from "zod";
import { withStandardDecorators, createToolResult, createToolResultError, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { chainCms } from "../../../cms-chain.js";
import { fetchPreviewUrl, previewUrlSchema } from "../../helpers/preview-url.js";
import { validateDocumentState, validationResultSchema, describeValidationOutcome } from "../../helpers/validate-document.js";
import { resolveEditorAliases } from "../../content/helpers/resolve-editor-aliases.js";
import { resolvePageCulture } from "../../content/helpers/resolve-page-culture.js";
import { fetchModuleGuide } from "../helpers/module-guide-api.js";
import { buildModulesValue } from "../helpers/module-values.js";
import { missingRequiredValues } from "../helpers/required-values.js";

const inputSchema = {
  name: z.string().describe("The name of the page to create"),
  documentTypeId: z.guid().describe("The page type (id from list-document-types)"),
  parentId: z.guid().optional().describe("The parent page. If omitted, the page is created at the root"),
  culture: z.string().optional().describe("Language (e.g. es) the page is written in, for page types with languages; defaults to the site's default"),
  modules: z.array(z.object({
    alias: z.string().describe("Module alias, from get-site-guide"),
    values: z.record(z.string(), z.any()).optional().describe("Field alias to plain value, in the format get-module-guide gives. isActive is true unless you set it."),
  })).min(1).describe("The sections of the page, in the order they should appear"),
  pageValues: z.array(z.object({
    alias: z.string(),
    value: z.any(),
  })).optional().describe("Properties of the page itself, such as seoTitle and seoDescription (get-document-type lists them). For tipoDeProyecto call list-project-types first."),
  allowMissingRequired: z.boolean().optional().describe("Create the draft even though required properties of the page are empty. Only after the editor said they cannot provide them yet."),
  newProjectTypes: z.array(z.string()).optional().describe("Project types that do not exist yet. Only after the editor agreed to create them: each one adds a filter to the website."),
};

const outputSchema = z.object({
  message: z.string(),
  id: z.string(),
  name: z.string(),
  previewUrl: previewUrlSchema,
  validation: validationResultSchema,
});

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "create-page-from-modules",
  description: "Create a complete page with its modules in one call, as a draft — it is NOT published. This is the preferred way to build a new page on this website. Call get-site-guide first and get-module-guide for every module you use. Prepare the media folders first (prepare-media-folders), upload the images (upload-media) and pass their ids. If something is wrong, nothing is created and all the problems are returned together. To change an existing page use add-blocklist-block or edit-block instead.",
  inputSchema,
  outputSchema,
  slices: ["create"],
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false },
  chainedDeps: ["create-document", "get-document-type-by-id", "get-data-types-by-id-array", "get-language"],
  handler: async ({ name, documentTypeId, parentId, culture, modules, pageValues, newProjectTypes, allowMissingRequired }) => {
    const guideResult = await fetchModuleGuide(documentTypeId);
    if (!guideResult.ok) return guideResult.errorResult;
    const { modulesProperty, modulesVaryByCulture, modules: available } = guideResult.guide;

    const built = buildModulesValue(modules, available);
    if (!built.ok) {
      return createToolResultError({ status: 400, title: "Nothing was created", detail: built.errors.join("\n") });
    }
    if (pageValues?.some((v) => v.alias === modulesProperty)) {
      return createToolResultError({ status: 400, title: "Nothing was created", detail: `Send the modules in "modules", not as the page value "${modulesProperty}".` });
    }

    const cultureResult = await resolvePageCulture(documentTypeId, culture);
    if (!cultureResult.ok) return cultureResult.errorResult;
    const { culture: pageCulture, documentType, siteCultures } = cultureResult;

    const missing = allowMissingRequired ? [] : missingRequiredValues(documentType.properties, pageValues);
    if (missing.length > 0) {
      return createToolResultError({
        status: 400,
        title: "Nothing was created",
        detail: `Required page properties are empty: ${missing.join(", ")}. Send them in "pageValues" (upload the file first if it is an image). If the editor cannot provide them yet, ask, then use allowMissingRequired.`,
      });
    }

    const resolved = await resolveEditorAliases(documentTypeId, pageValues, { defaultCulture: pageCulture, documentType, siteCultures });
    if (!resolved.ok) return resolved.errorResult;

    const createResult = await chainCms("create-document", {
      documentTypeId,
      name,
      values: [
        ...(resolved.values ?? []),
        { alias: modulesProperty, editorAlias: "Umbraco.BlockList", value: built.value, culture: modulesVaryByCulture ? pageCulture : null, segment: null },
      ],
      ...(pageCulture ? { cultures: [pageCulture] } : {}),
      ...(parentId ? { parentId } : {}),
    }, { newProjectTypes });
    if (!createResult.ok) return createResult.errorResult;
    const id = createResult.data.id;

    const validation = await validateDocumentState(id);
    return createToolResult({
      message: describeValidationOutcome(`Created draft page "${name}" with ${modules.length} module(s)`, validation),
      id,
      name,
      previewUrl: await fetchPreviewUrl(id),
      validation,
    });
  },
};

export default withStandardDecorators(tool);
