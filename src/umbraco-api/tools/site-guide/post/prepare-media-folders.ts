import { z } from "zod";
import { withStandardDecorators, createToolResult, createToolResultError, ToolDefinition } from "@umbraco-cms/mcp-server-sdk";
import { chainCms } from "../../../cms-chain.js";
import { listMediaItems, type MediaItem } from "../../media/helpers/list-media.js";
import { typeKey } from "../helpers/project-types.js";

const GALLERY = "Galería";

/** Reuses a folder with the same name (whatever its case or accents), or creates it. */
async function findOrCreate(name: string, siblings: MediaItem[], parentId?: string) {
  const found = siblings.find((i) => i.isFolder && typeKey(i.name) === typeKey(name));
  if (found) return { ok: true as const, id: found.id, name: found.name, created: false };

  const result = await chainCms("create-media-folder", { name, parentId });
  if (!result.ok) return result;
  return { ok: true as const, id: result.data.id, name, created: true };
}

const folderSchema = z.object({
  id: z.string(),
  name: z.string(),
  created: z.boolean(),
  files: z.array(z.object({ id: z.string(), name: z.string() })).describe("Already there: reuse them instead of uploading again"),
});

const inputSchema = {
  pageName: z.string().min(1).describe("Name of the page or project the files are for"),
  gallery: z.boolean().optional().default(true).describe('Also prepare the "Galería" subfolder (projects always need it)'),
};

const outputSchema = z.object({
  instructions: z.string(),
  folder: folderSchema,
  gallery: folderSchema.nullable(),
});

const tool: ToolDefinition<typeof inputSchema, typeof outputSchema> = {
  name: "prepare-media-folders",
  description: 'Get the media folders of a page or project, creating the missing ones: one folder per page at the root of the library, with a "Galería" subfolder inside. Call it BEFORE uploading any file for a page, then pass the folder ids as parentId to upload-media.',
  inputSchema,
  outputSchema,
  slices: ["create"],
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true },
  chainedDeps: ["create-media-folder", "get-media-root", "get-media-children"],
  handler: async ({ pageName, gallery }) => {
    if (!typeKey(pageName)) {
      return createToolResultError({ status: 400, title: "Missing name", detail: "pageName needs letters or numbers." });
    }

    const root = await listMediaItems();
    if (!root.ok) return root.errorResult;
    const folder = await findOrCreate(pageName.trim(), root.items);
    if (!folder.ok) return folder.errorResult;

    const content = folder.created ? { ok: true as const, items: [] } : await listMediaItems(folder.id);
    if (!content.ok) return content.errorResult;

    const files = (items: MediaItem[]) => items.filter((i) => !i.isFolder).map(({ id, name }) => ({ id, name }));
    const describe = (f: { id: string; name: string; created: boolean }, items: MediaItem[]) =>
      ({ id: f.id, name: f.name, created: f.created, files: files(items) });

    let galleryResult = null;
    if (gallery) {
      const sub = await findOrCreate(GALLERY, content.items, folder.id);
      if (!sub.ok) return sub.errorResult;
      const inside = sub.created ? { ok: true as const, items: [] } : await listMediaItems(sub.id);
      if (!inside.ok) return inside.errorResult;
      galleryResult = describe(sub, inside.items);
    }

    return createToolResult({
      instructions: `Upload the main image into "folder" with the name "Imagen Principal". Upload every other photo and video into "gallery". Point the Galería module at "gallery". Videos are stored there but the gallery module only shows images. Do not upload audio files: the website has no audio support.`,
      folder: describe(folder, content.items),
      gallery: galleryResult,
    });
  },
};

export default withStandardDecorators(tool);
