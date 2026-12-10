/**
 * The page a person sees when opening the server's address in a browser.
 * It replaces the default one of @umbraco-cms/mcp-hosted, which prints the server
 * name, version, transport and the address of the Umbraco site.
 */

import { DOLCE_VITA_WOFF, HANDMADE_LOGO, OUTFIT_WOFF2 } from "./brand-assets.js";

const UMBRACO_MARK = `<svg class="umbraco" viewBox="0 0 315.89 315.89" role="img" aria-label="Umbraco"><path fill="currentColor" d="M0 157.74a157.95 157.95 0 11158 158.15A157.95 157.95 0 010 157.74zm154.74 54.09a155.41 155.41 0 01-36.5-3.29 27.92 27.92 0 01-19.94-16q-5.35-12.34-5.21-38.1a243 243 0 011.69-26.84q1.55-13 3.09-21.46l1.07-5.59a2 2 0 000-.49 3.2 3.2 0 00-2.65-3.17l-20.37-3.22h-.44a3.19 3.19 0 00-3.11 2.48c-.35 1.31-.56 2.27-1.17 5.38-1.16 6-2.24 11.85-3.43 20.38a264.17 264.17 0 00-2.3 27.94 145.24 145.24 0 000 19.57q.72 25.94 8.9 41.42t27.72 22.3q19.53 6.81 54.43 6.66h2.91q34.94.15 54.41-6.66t27.71-22.3q8.17-15.53 8.91-41.42a145.24 145.24 0 000-19.57 266.84 266.84 0 00-2.3-27.94c-1.2-8.44-2.27-14.26-3.44-20.38-.61-3.11-.81-4.07-1.16-5.38a3.21 3.21 0 00-3.12-2.48h-.52l-20.38 3.18a3.2 3.2 0 00-2.68 3.17 4 4 0 000 .49l1.08 5.59q1.55 8.48 3.12 21.46a245.68 245.68 0 011.65 26.84q.27 25.69-5.21 38.07a27.9 27.9 0 01-19.76 16.07 155.19 155.19 0 01-36.48 3.29z"/></svg>`;

const LINK_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.700.3l3-3a4 4 0 0 0-5.700-5.600l-1.500 1.500"/><path d="M14 10a4 4 0 0 0-5.700-.3l-3 3a4 4 0 0 0 5.700 5.600l1.500-1.500"/></svg>`;

/** A person opening the root in a browser, as opposed to an MCP client calling it. */
export function isLandingRequest(request: Request): boolean {
  return (
    request.method === "GET" &&
    new URL(request.url).pathname === "/" &&
    !request.headers.has("Authorization") &&
    !request.headers.get("Accept")?.includes("text/event-stream")
  );
}

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function render(address: string, nonce: string): string {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Handmade Architecture · Asistente de contenido</title>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect width='32' height='32' fill='%23464646'/%3E%3Cpath d='M7 22h18' stroke='%23ff4438' stroke-width='3'/%3E%3C/svg%3E">
<style nonce="${nonce}">
  @font-face { font-family: "Outfit"; src: url(data:font/woff2;base64,${OUTFIT_WOFF2}) format("woff2"); font-weight: 100 900; }
  @font-face { font-family: "Dolce Vita"; src: url(data:font/woff;base64,${DOLCE_VITA_WOFF}) format("woff"); }
  /* The website's colours: its greys, white lines, and the orange only as a line */
  :root { --grey: #464646; --panel: rgb(30 30 30 / .72); --line: rgb(255 255 255 / .28); --soft: rgb(255 255 255 / .78); --orange: #ff4438; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { min-height: 100vh; display: flex; flex-direction: column; align-items: center; justify-content: center;
    padding: 2.5rem 1.25rem; background: var(--grey); color: #fff; font: 300 1.05rem/1.6 "Outfit", "Futura", "Century Gothic", sans-serif; }
  main { width: 100%; max-width: 34rem; text-align: center; }
  .bridge { display: flex; align-items: center; justify-content: center; gap: 1rem; }
  .logo { width: min(13rem, 52vw); height: auto; flex: none; }
  .wire { display: flex; align-items: center; gap: .5rem; flex: 1; max-width: 7rem; }
  .wire::before, .wire::after { content: ""; flex: 1; border-top: 1px solid var(--line); }
  .wire svg { flex: none; color: var(--orange); }
  .umbraco { width: 3rem; height: 3rem; flex: none; }
  h1 { font: 400 clamp(2rem, 7vw, 2.75rem)/1.15 "Dolce Vita", "Outfit", sans-serif; margin: 3rem 0 .75rem; }
  .lead { color: var(--soft); text-wrap: balance; }
  .address { display: flex; flex-wrap: wrap; gap: .5rem; margin: 2rem 0; padding: .5rem; background: var(--panel); border: 1px solid var(--line); }
  code { flex: 1; align-self: center; padding: .25rem .5rem; font: inherit; font-weight: 400; overflow-wrap: anywhere; user-select: all; }
  button { font: 400 1rem "Outfit", sans-serif; padding: .65rem 1.5rem; border: 1px solid var(--line); border-bottom-color: var(--orange);
    background: transparent; color: #fff; cursor: pointer; }
  button:hover { border-color: var(--orange); }
  button:focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
  .tabs { display: grid; grid-template-columns: 1fr 1fr; text-align: left; }
  .tabs input { position: absolute; opacity: 0; pointer-events: none; }
  .tabs label { grid-row: 1; padding: .7rem; text-align: center; border-bottom: 1px solid var(--line); color: var(--soft); cursor: pointer; }
  #claude:checked ~ [for="claude"], #chatgpt:checked ~ [for="chatgpt"] { color: #fff; border-bottom: 2px solid var(--orange); }
  #claude:focus-visible ~ [for="claude"], #chatgpt:focus-visible ~ [for="chatgpt"] { outline: 2px solid #fff; }
  .panel { display: none; grid-row: 2; grid-column: 1 / -1; }
  #claude:checked ~ .claude, #chatgpt:checked ~ .chatgpt { display: block; }
  ol { list-style: none; counter-reset: step; }
  li { counter-increment: step; display: flex; gap: 1rem; padding: .8rem 0; border-bottom: 1px solid var(--line); }
  li::before { content: counter(step, decimal-leading-zero); color: var(--soft); font-weight: 500; }
  .note { padding-top: .8rem; font-size: .9rem; color: var(--soft); }
  strong { font-weight: 500; }
  footer { margin-top: 3rem; font-size: .85rem; color: var(--soft); }
  footer a { color: inherit; text-decoration-color: var(--orange); text-underline-offset: 4px; }
</style>
</head>
<body>
<main>
  <div class="bridge">
    ${HANDMADE_LOGO}
    <span class="wire">${LINK_ICON}</span>
    ${UMBRACO_MARK}
  </div>
  <h1>Tu web, conversando</h1>
  <p class="lead">Conecta tu asistente de IA con Umbraco para crear, revisar y publicar el contenido de la web.</p>
  <div class="address">
    <code id="address">${escapeHtml(address)}</code>
    <button type="button" id="copy" aria-live="polite">Copiar</button>
  </div>
  <div class="tabs" role="radiogroup" aria-label="Elige tu asistente">
    <input type="radio" name="assistant" id="claude" checked>
    <input type="radio" name="assistant" id="chatgpt">
    <label for="claude">Claude</label>
    <label for="chatgpt">ChatGPT</label>
    <section class="panel claude">
      <ol>
        <li><span>Copia la dirección de arriba.</span></li>
        <li><span>En Claude, abre <strong>Customize → Connectors</strong>, pulsa <strong>Add</strong> y elige <strong>Custom → Web</strong>.</span></li>
        <li><span>Pega la dirección y pulsa <strong>Add</strong>.</span></li>
        <li><span>Pulsa <strong>Connect</strong> e inicia sesión con tu usuario de Umbraco.</span></li>
      </ol>
      <p class="note">En los planes Team y Enterprise, el conector lo añade primero el propietario de la organización.</p>
    </section>
    <section class="panel chatgpt">
      <ol>
        <li><span>Copia la dirección de arriba.</span></li>
        <li><span>En chatgpt.com, abre <strong>Plugins</strong>, pulsa <strong>+</strong> y elige <strong>Add custom MCP server</strong>.</span></li>
        <li><span>Ponle un nombre, pega la dirección y deja la autenticación en <strong>OAuth</strong>.</span></li>
        <li><span>Acepta el aviso, créalo e inicia sesión con tu usuario de Umbraco.</span></li>
      </ol>
      <p class="note">Solo en la versión web y en los planes Business, Enterprise y Edu.</p>
    </section>
  </div>
</main>
<footer>Desarrollado por <a href="https://webngo.es" target="_blank" rel="noopener noreferrer">WebNGo</a></footer>
<script nonce="${nonce}">
  document.getElementById("copy").addEventListener("click", async (event) => {
    const button = event.currentTarget;
    try {
      await navigator.clipboard.writeText(document.getElementById("address").textContent);
      button.textContent = "Copiada";
    } catch {
      getSelection().selectAllChildren(document.getElementById("address"));
      button.textContent = "Pulsa Ctrl+C";
    }
    setTimeout(() => (button.textContent = "Copiar"), 2000);
  });
</script>
</body>
</html>`;
}

export function landingPage(request: Request): Response {
  const nonce = crypto.randomUUID().replaceAll("-", "");
  return new Response(render(`https://${new URL(request.url).host}`, nonce), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Content-Security-Policy": `default-src 'none'; style-src 'nonce-${nonce}'; script-src 'self' 'nonce-${nonce}'; connect-src 'self'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
      "X-Content-Type-Options": "nosniff",
      "X-Frame-Options": "DENY",
      "Referrer-Policy": "no-referrer",
      "Cache-Control": "no-store",
    },
  });
}
