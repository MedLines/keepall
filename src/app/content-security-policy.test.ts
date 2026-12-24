import { describe, expect, test } from "vitest";
import nextConfig from "../../next.config";
import { bridgePolicy, pagePolicy } from "./content-security-policy";

const PRODUCTION = { NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "production", NEXT_PUBLIC_KEEPALL_RELAY_URL: "https://relay.example.com/base" };

/** A policy's directives by name, so a test reads one directive and not the whole string. */
function directives(policy: string): Record<string, string[]> {
  return Object.fromEntries(policy.split("; ").map((part) => {
    const [name, ...sources] = part.split(" ");
    return [name, sources];
  }));
}

describe("page policy", () => {
  const policy = directives(pagePolicy(PRODUCTION));

  test("keeps scripts, plugins, forms and framing to Keepall itself", () => {
    expect(policy["default-src"]).toEqual(["'self'"]);
    expect(policy["script-src"]).toEqual(["'self'", "'unsafe-inline'", "'wasm-unsafe-eval'"]);
    expect(policy["object-src"]).toEqual(["'none'"]);
    expect(policy["base-uri"]).toEqual(["'self'"]);
    expect(policy["form-action"]).toEqual(["'self'"]);
    expect(policy["frame-ancestors"]).toEqual(["'none'"]);
  });

  test("connects only to Keepall and the configured relay", () => {
    expect(policy["connect-src"]).toEqual(["'self'", "blob:", "data:", "wss://relay.example.com"]);
  });

  test("allows local files as pictures, video, workers and PDF frames, and favicons from any site", () => {
    expect(policy["img-src"]).toEqual(["'self'", "blob:", "data:", "https:", "http:"]);
    expect(policy["media-src"]).toEqual(["'self'", "blob:"]);
    expect(policy["worker-src"]).toEqual(["'self'", "blob:"]);
    expect(policy["frame-src"]).toEqual(["blob:"]);
  });

  test("a relay address keeps its port and becomes a WebSocket address", () => {
    const connect = (relay: string) => directives(pagePolicy({ ...PRODUCTION, NEXT_PUBLIC_KEEPALL_RELAY_URL: relay }))["connect-src"].slice(3);
    expect(connect("http://localhost:8787")).toEqual(["ws://localhost:8787"]);
    expect(connect("wss://relay.example.com:8443")).toEqual(["wss://relay.example.com:8443"]);
  });

  test("without a relay, a local build may use one on this computer and a Vercel build none", () => {
    expect(directives(pagePolicy({ NODE_ENV: "production" }))["connect-src"]).toEqual(["'self'", "blob:", "data:", "ws://localhost:*", "ws://127.0.0.1:*"]);
    expect(directives(pagePolicy({ NODE_ENV: "production", VERCEL: "1", VERCEL_ENV: "preview" }))["connect-src"].join(" ")).not.toContain("ws://");
  });
});

test("the bridge has the page policy, except that only Keepall Capture may frame it", () => {
  const { "frame-ancestors": bridgeAncestors, ...bridge } = directives(bridgePolicy(PRODUCTION));
  const { "frame-ancestors": pageAncestors, ...page } = directives(pagePolicy(PRODUCTION));
  expect(bridge).toEqual(page);
  expect(pageAncestors).toEqual(["'none'"]);
  expect(bridgeAncestors).toEqual(["chrome-extension://flmcadkppebdjebeiiellmeldfbckppo", "chrome-extension://ehloefgfecmfjbncknaoleakbnjhkpea"]);
});

test("eval and local servers are allowed in development only", () => {
  const development = directives(pagePolicy({ NODE_ENV: "development", NEXT_PUBLIC_AGENTATION_ENDPOINT: "http://192.168.1.4:4747/api" }));
  expect(development["script-src"]).toContain("'unsafe-eval'");
  expect(development["connect-src"]).toEqual(expect.arrayContaining(["http://localhost:*", "ws://localhost:*", "http://192.168.1.4:4747"]));
  for (const env of [PRODUCTION, { ...PRODUCTION, VERCEL_ENV: "preview" }, {}]) {
    for (const policy of [pagePolicy(env), bridgePolicy(env)]) {
      expect(policy).not.toContain("'unsafe-eval'");
      expect(policy).not.toContain("http://localhost");
    }
  }
});

test("only Vercel previews allow Vercel's toolbar", () => {
  expect(pagePolicy(PRODUCTION)).not.toContain("vercel");
  const preview = directives(pagePolicy({ ...PRODUCTION, VERCEL_ENV: "preview" }));
  for (const name of ["script-src", "style-src", "font-src", "connect-src", "frame-src"]) expect(preview[name]).toContain("https://vercel.live");
});

/** The policy next.config.ts sends for a path. As in Next, a later rule replaces an earlier one's header. */
async function policyFor(path: string): Promise<string | undefined> {
  let policy: string | undefined;
  for (const { source, headers } of await nextConfig.headers!()) {
    const pattern = new RegExp(`^${source.replace(/:path\*/, ".*").replace(/:path\((.*)\)$/, "$1")}$`);
    if (pattern.test(path)) policy = headers.find(({ key }) => key === "Content-Security-Policy")?.value ?? policy;
  }
  return policy;
}

test("the app, the website and the design site send the page policy, and the bridge its own", async () => {
  for (const path of ["/", "/items/abc", "/settings", "/review", "/connect", "/about", "/fr/help", "/design", "/design/colors", "/colors", "/ocr/7.0.0/recognize.js"]) {
    expect(await policyFor(path), path).toBe(pagePolicy(process.env));
  }
  expect(await policyFor("/extension-bridge")).toBe(bridgePolicy(process.env));
  expect(await policyFor("/sw.js")).toBe("default-src 'self'; script-src 'self'; connect-src 'self' https:");
});
