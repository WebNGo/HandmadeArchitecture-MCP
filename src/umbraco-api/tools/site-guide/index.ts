import { ToolCollectionExport } from "@umbraco-cms/mcp-server-sdk";
import getSiteGuideTool from "./get/get-site-guide.js";
import getModuleGuideTool from "./get/get-module-guide.js";
import createPageFromModulesTool from "./post/create-page-from-modules.js";
import listProjectTypesTool from "./get/list-project-types.js";
import setProjectTypesTool from "./put/set-project-types.js";
import prepareMediaFoldersTool from "./post/prepare-media-folders.js";

const collection: ToolCollectionExport = {
  metadata: {
    name: "site-guide",
    displayName: "Site Guide",
    description: "Learn the website's page modules and build pages with them",
  },
  tools: () => [getSiteGuideTool, getModuleGuideTool, createPageFromModulesTool, listProjectTypesTool, setProjectTypesTool, prepareMediaFoldersTool],
};

export default collection;
