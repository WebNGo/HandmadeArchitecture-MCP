/**
 * Reads the site's module guide from the endpoint the Umbraco site itself exposes
 * (`ModuleGuideApiController` in the WebNGo site template). It is a custom
 * endpoint, so there is no chained CMS tool for it: it is called directly, with
 * the signed-in user's token.
 */
import { createToolResultError, UmbracoManagementClient } from "@umbraco-cms/mcp-server-sdk";

export interface ModuleField {
  alias: string;
  editorAlias: string;
  mandatory: boolean;
  /** Element type of the items, for a block list inside a module. */
  item?: { id: string; alias: string; fields: ModuleField[] } | null;
}

export interface SiteModule {
  id: string;
  alias: string;
  name: string;
  summary: string;
  guide: string;
  fields: ModuleField[];
}

export interface ModuleGuide {
  siteGuide: string;
  /** Alias of the page property that holds the modules. */
  modulesProperty: string;
  /** Whether the page type stores the modules once per language. */
  modulesVaryByCulture: boolean;
  modules: SiteModule[];
}

export type ModuleGuideResult =
  | { ok: true; guide: ModuleGuide }
  | { ok: false; errorResult: ReturnType<typeof createToolResultError> };

export async function fetchModuleGuide(pageTypeId?: string): Promise<ModuleGuideResult> {
  try {
    const guide = (await UmbracoManagementClient<ModuleGuide>({
      url: "/umbraco/management/api/v1/webngo/module-guide",
      method: "GET",
      ...(pageTypeId ? { params: { pageTypeId } } : {}),
    })) as ModuleGuide;

    if (Array.isArray(guide?.modules)) return { ok: true, guide };
  } catch (error) {
    console.warn(`Module guide request failed: ${error instanceof Error ? error.message : String(error)}`);
  }

  return {
    ok: false,
    errorResult: createToolResultError({
      status: 404,
      title: "Module guide not available",
      detail: pageTypeId
        ? "This page type does not take modules, or the site does not provide a module guide. Check the page type with list-document-types."
        : "The site does not provide a module guide. It needs the module-guide endpoint of the WebNGo site template, and a user with access to the Content section.",
    }),
  };
}
