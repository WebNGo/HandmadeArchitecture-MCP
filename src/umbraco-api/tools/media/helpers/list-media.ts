import { chainCms, type ChainError } from "../../../cms-chain.js";
import { buildChainedCursor } from "../../helpers/tree-walker.js";
import { isFolderAlias, resolveMediaTypeAliases } from "./resolve-media-type.js";

const PAGE_SIZE = 100;

export type MediaItem = { id: string; name: string; isFolder: boolean };

/** Everything directly inside a media folder, or at the root of the library. */
export async function listMediaItems(parentId?: string): Promise<{ ok: true; items: MediaItem[] } | ChainError> {
  const items: MediaItem[] = [];
  for (let skip = 0; ; skip += PAGE_SIZE) {
    const cursor = buildChainedCursor(skip, PAGE_SIZE);
    const result = parentId
      ? await chainCms("get-media-children", { parentId, cursor })
      : await chainCms("get-media-root", { cursor });
    if (!result.ok) return result;

    const page = result.data.items ?? [];
    const aliases = await resolveMediaTypeAliases(page.map((i) => i.mediaType?.id));
    items.push(...page.map((i) => ({
      id: i.id,
      name: i.variants?.[0]?.name ?? "",
      isFolder: isFolderAlias(aliases.get(i.mediaType?.id ?? "") ?? ""),
    })));
    if (page.length < PAGE_SIZE) return { ok: true, items };
  }
}
