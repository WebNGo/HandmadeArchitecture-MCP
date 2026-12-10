import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { createMockRequestHandlerExtra } from "./setup.js";
import { callTool } from "../../../../testing/call-tool-with-validation.js";
import { mcpClientManager } from "../../../mcp-client.js";
import uploadMediaTool from "../post/upload-media.js";

// No Umbraco needed: the chained CMS tools are faked.
describe("upload-media rules", () => {
  const extra = createMockRequestHandlerExtra();
  const original = mcpClientManager.callTool;
  const calls: { tool: string; args: any }[] = [];
  const ok = (structuredContent: unknown) => ({ content: [], structuredContent }) as any;
  let existing: string[];

  beforeEach(() => {
    calls.length = 0;
    existing = [];
    mcpClientManager.callTool = jest.fn(async (_server: string, tool: string, args: any) => {
      calls.push({ tool, args });
      if (tool === "get-media-root") {
        return ok({ items: existing.map((name, i) => ({ id: `id-${i}`, variants: [{ name }], mediaType: { id: "t" } })) });
      }
      if (tool === "get-media-type-by-id") return ok({ alias: "Image" });
      if (tool === "create-media") return ok({ message: "Uploaded.", name: args.name, id: "new-id" });
      if (tool === "get-media-by-id") return ok({ values: [{ alias: "umbracoFile", value: "f" }], variants: [{ name: "Casa" }] });
      return ok({});
    }) as any;
  });

  afterEach(() => {
    mcpClientManager.callTool = original;
  });

  const upload = (extraArgs: Record<string, unknown>) =>
    callTool(uploadMediaTool, { sourceType: "url", fileUrl: "https://example.com/a.png", name: "Casa", mediaTypeName: "Image", ...extraArgs } as any, extra);

  it("rejects an image without alternative text", async () => {
    const result = await upload({ altText: "  " });

    expect(result.isError).toBe(true);
    expect(calls).toHaveLength(0);
  });

  it("does not upload a name that is already in the folder", async () => {
    existing = ["casa"];

    const result = await upload({ altText: "A house" });

    expect((result.structuredContent as { id: string }).id).toBe("id-0");
    expect(calls.map((c) => c.tool)).not.toContain("create-media");
  });

  it("uploads and saves the alternative text, keeping the file", async () => {
    await upload({ altText: "A house" });

    const update = calls.find((c) => c.tool === "update-media")!;
    expect(update.args.data.values).toEqual([
      { alias: "umbracoFile", value: "f" },
      { alias: "altAttribute", value: "A house", culture: null, segment: null },
    ]);
    expect(calls.find((c) => c.tool === "create-media")!.args).not.toHaveProperty("altText");
  });
});
