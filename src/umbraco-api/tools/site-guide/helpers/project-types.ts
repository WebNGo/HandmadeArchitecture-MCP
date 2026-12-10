/**
 * Project types are free tags (`tipoDeProyecto`) that the website turns into the
 * filters of the project list, so a second spelling means a second filter.
 * Every write of the property goes through `guardProjectTypes` (see cms-chain):
 * an existing spelling is reused, and a type nobody has used needs to be named
 * explicitly as new.
 */
import { UmbracoManagementClient } from "@umbraco-cms/mcp-server-sdk";

export const PROJECT_TYPE_ALIAS = "tipoDeProyecto";

export interface ProjectType {
  name: string;
  culture: string | null;
  projects: number;
}

/** Undefined when the site does not provide the list. */
export async function fetchProjectTypes(): Promise<ProjectType[] | undefined> {
  try {
    const types = (await UmbracoManagementClient<ProjectType[]>({
      url: "/umbraco/management/api/v1/webngo/project-types",
      method: "GET",
    })) as ProjectType[];
    return Array.isArray(types) ? types : undefined;
  } catch (error) {
    console.warn(`Project types request failed: ${error instanceof Error ? error.message : String(error)}`);
    return undefined;
  }
}

/** Case, accents, spaces and punctuation do not make a different type. */
export const typeKey = (text: string) =>
  text.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "");

function readNames(value: unknown): string[] {
  let list = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      list = value.split(",");
    }
  }
  if (!Array.isArray(list)) return typeof list === "string" ? [list.trim()] : [];
  return list.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean);
}

export function matchProjectTypes(value: unknown, culture: string | null, existing: ProjectType[], allowedNew: string[] = []) {
  // Most used first, so the winner among spellings already duplicated is the common one
  const known = new Map<string, string>();
  for (const type of [...existing].sort((a, b) => b.projects - a.projects)) {
    const sameLanguage = !culture || !type.culture || type.culture.toLowerCase() === culture.toLowerCase();
    if (sameLanguage && !known.has(typeKey(type.name))) known.set(typeKey(type.name), type.name);
  }

  const allowed = new Set(allowedNew.map(typeKey));
  const names = new Map<string, string>();
  const unknown: string[] = [];
  for (const name of readNames(value)) {
    const key = typeKey(name);
    const match = known.get(key);
    if (!match && !allowed.has(key)) unknown.push(name);
    if (!names.has(key)) names.set(key, match ?? name);
  }

  return { names: [...names.values()], unknown, existing: [...known.values()] };
}

type PropertyValue = { alias?: string; value?: unknown; culture?: string | null };

/**
 * Checks the project types inside the arguments of a document write. Returns the
 * arguments with existing spellings applied, or the problem to report.
 */
export async function guardProjectTypes(
  args: Record<string, unknown>,
  allowedNew?: string[],
): Promise<{ ok: true; args: Record<string, unknown> } | { ok: false; detail: string }> {
  const data = args.data as Record<string, unknown> | undefined;
  const lists = [args.values, args.properties, data?.values].filter(Array.isArray) as PropertyValue[][];
  if (!lists.some((list) => list.some((v) => v.alias === PROJECT_TYPE_ALIAS))) return { ok: true, args };

  const existing = await fetchProjectTypes();
  if (!existing) return { ok: true, args };

  const unknown = new Set<string>();
  const options = new Set<string>();
  const fix = (list: unknown) =>
    Array.isArray(list)
      ? (list as PropertyValue[]).map((v) => {
          if (v.alias !== PROJECT_TYPE_ALIAS || v.value === null || v.value === undefined) return v;
          const match = matchProjectTypes(v.value, v.culture ?? null, existing, allowedNew);
          match.unknown.forEach((name) => unknown.add(name));
          match.existing.forEach((name) => options.add(name));
          return { ...v, value: match.names };
        })
      : list;

  const fixed = {
    ...args,
    ...(args.values ? { values: fix(args.values) } : {}),
    ...(args.properties ? { properties: fix(args.properties) } : {}),
    ...(data?.values ? { data: { ...data, values: fix(data.values) } } : {}),
  };

  if (unknown.size === 0) return { ok: true, args: fixed };

  return {
    ok: false,
    detail:
      `Nothing was saved. These project types do not exist yet: ${[...unknown].join(", ")}. ` +
      `Existing ones: ${options.size ? [...options].join(", ") : "(none)"}. ` +
      "Reuse an existing one when it means the same. Only if the editor agrees to a new filter on the website, " +
      "name it in newTypes (set-project-types) or newProjectTypes (create-page-from-modules).",
  };
}
