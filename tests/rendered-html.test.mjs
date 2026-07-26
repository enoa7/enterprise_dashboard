import assert from "node:assert/strict";
import test from "node:test";

async function render(pathname = "/") {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request(`http://localhost${pathname}`, {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the ASE portfolio dashboard", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>ASE Strategic Delivery Portfolio<\/title>/i);
  assert.match(html, /Strategic Delivery Portfolio/);
  assert.match(html, /Leadership attention/);
  assert.match(html, /Leadership decisions/);
  assert.match(html, /Critical portfolio risks/);
  assert.match(html, /Initiatives requiring oversight/);
  assert.match(html, /Portfolio roadmap and milestone outlook/);
  assert.match(html, /EXECUTIVE TIMELINE/i);
  assert.match(html, /Customer Onboarding Simplification/);
  assert.match(html, /Loading sample CSV/);
  assert.match(html, /Initiative master/);
  assert.match(html, /Governance master/);
  assert.match(html, /lifecycle gates/i);
  assert.match(html, /Three independent master datasets/);
  assert.match(html, /Choose CSV/);
  assert.match(html, /Data administration/);
  assert.doesNotMatch(html, /Avg\. progress|Lifecycle distribution|Initiative health/);
  assert.doesNotMatch(html, /TEAM DELIVERY &amp; HEALTH/i);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("server-renders the separate team support view", async () => {
  const response = await render("/teams");
  assert.equal(response.status, 200);

  const html = await response.text();
  assert.match(html, /Team Delivery &amp; Health/);
  assert.match(html, /Support, do not rank/);
  assert.match(html, /Plan reliability/);
  assert.match(html, /Blocked work/);
  assert.match(html, /Outcome confidence/);
  assert.match(html, /Download team sample/);
});
