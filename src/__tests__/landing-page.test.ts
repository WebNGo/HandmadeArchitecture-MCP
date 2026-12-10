import { describe, it, expect } from "@jest/globals";
import { isLandingRequest, landingPage } from "../landing/landing-page.js";

const request = (path = "/", init: RequestInit = {}) => new Request(`https://mcp.example.com${path}`, init);

describe("landing page", () => {
  it("is only served to a browser opening the root", () => {
    expect(isLandingRequest(request())).toBe(true);
    expect(isLandingRequest(request("/authorize"))).toBe(false);
    expect(isLandingRequest(request("/", { method: "POST" }))).toBe(false);
    expect(isLandingRequest(request("/", { headers: { Authorization: "Bearer x" } }))).toBe(false);
    expect(isLandingRequest(request("/", { headers: { Accept: "text/event-stream" } }))).toBe(false);
  });

  it("shows the address to connect to and no server details", async () => {
    const response = landingPage(request());
    const html = await response.text();

    expect(html).toContain("https://mcp.example.com");
    expect(html).toContain('<label for="claude">');
    expect(html).toContain('<label for="chatgpt">');
    expect(html).not.toMatch(/umbraco-cms-editor|Streamable|azurewebsites|v\d+\.\d+\.\d+/);
    expect(response.headers.get("Content-Security-Policy")).toContain("default-src 'none'");
  });
});
