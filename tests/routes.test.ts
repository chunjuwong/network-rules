import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
import { createHash } from "node:crypto";
import { checkEntries } from "../src/artifacts.ts";
import type { Options, generate } from "../src/engine.ts";
const read = (f: string) => readFileSync("dist/" + f, "utf8");
const manifest = JSON.parse(read("manifest.json"));
const html = read("index.html");
const source = html.split("<script>")[1].split("const data=")[0];
const gen = (o: Partial<Options> = {}) => {
  const f = runInNewContext(source + "\ngenerate", { URL }) as typeof generate;
  const data = JSON.parse(html.split("const data=")[1].split(",base=")[0]);
  return f(data, {
    mode: "overlay",
    client: "flclash",
    group: "PROXY",
    url: "https://example.invalid/nodes",
    remote: "",
    privacy: false,
    dns: false,
    wifi: false,
    geo: false,
    advanced: false,
    ...o,
  });
};
const base = {
  "proxy-groups": [{ name: "PROXY", type: "select", proxies: ["DIRECT"] }],
  rules: ["DOMAIN,ads.example.com,REJECT", "MATCH,DIRECT"],
};
function apply(config: unknown = base, o: Partial<Options> = {}) {
  return runInNewContext(
    gen(o).body + "\nmain(config)",
    { config },
    { timeout: 2000 },
  );
}
function match(host: string, privacy = false) {
  const h = host.toLowerCase().replace(/\.$/, "");
  for (const rule of apply(base, { privacy }).rules) {
    const [type, d, target] = rule.split(",");
    if (type === "DOMAIN-SUFFIX" && (h === d || h.endsWith("." + d)))
      return target;
  }
  return "original";
}
test.each([
  "api.openai.com",
  "chatgpt.com",
  "Business.TikTok.com.",
  "ads.facebook.com",
  "instagram.com",
  "t.me",
  "web.whatsapp.com",
  "accounts.google.com",
  "login.microsoftonline.com",
  "imap.zoho.com",
  "mail.yandex.ru",
  "mail.proton.me",
  "app.tuta.com",
  "registry.npmjs.org",
  "github.com",
  "www.paypal.com",
  "checkout.stripe.com",
  "www.shopify.com",
  "www.netflix.com",
  "one.nz",
  "tello.com",
  "www.google-analytics.com",
  "challenges.cloudflare.com",
])("%s uses main", (h) => expect(match(h)).toBe("PROXY"));
test.each([
  "local",
  "nas.local",
  "home.arpa",
  "news.qq.com",
  "www.baidu.com",
  "jd.com",
])("%s direct", (h) => expect(match(h)).toBe("DIRECT"));
test.each([
  "notopenai.com",
  "openai.com.invalid",
  "www.unknown.cn",
  "epdg.epc.mnc000.mcc000.pub.3gppnetwork.org",
  "shared.cloudfront.net",
])("%s falls through", (h) => expect(match(h)).toBe("original"));
test("missing presets or rules fail even if omitted from manifest", () => {
  const online = manifest.channel !== "offline";
  checkEntries(manifest.files, online);
  for (const key of Object.keys(manifest.files).filter((k) =>
    /^(flclash\/Network|panels\/stash-egress\.stoverride|stash\/(standard|filtered)|rules\/(ipv4|ipv6|filter|global|direct)\.yaml)/.test(
      k,
    ),
  )) {
    const rest = { ...manifest.files };
    delete rest[key];
    expect(() => checkEntries(rest, online)).toThrow(key);
  }
});
test("manifest domain count", () => {
  expect(manifest.count).toBeGreaterThan(7900);
  expect(manifest.count).toBeLessThan(9900);
});
// Large offline YAML files should not consume the timeout for other artifacts.
for (const [path, hash] of Object.entries(manifest.files)) {
  test("artifact " + path, () => {
    const body = read(path);
    expect(createHash("sha256").update(body).digest("hex")).toBe(hash);
    if (path.endsWith(".yaml") || path.endsWith(".stoverride"))
      expect(parse(body)).toBeTruthy();
  });
}
test("optional filtering", () => {
  expect(match("ad.doubleclick.net")).toBe("original");
  expect(match("ad.doubleclick.net", true)).toBe("REJECT");
  expect(match("ads.google.com", true)).toBe("PROXY");
});
test("idempotent overlay and no input changes", () => {
  const first = apply();
  expect(apply(first)).toEqual(first);
  expect(first.rules[0]).toEqual(base.rules[0]);
  expect(first.rules.at(-1)).toBe("MATCH,DIRECT");
  expect(first.dns).toBeUndefined();
  expect(base.rules).toHaveLength(2);
  expect(first.rules.join(" ")).not.toMatch(
    /DST-PORT|NETWORK,UDP|GEOIP|,REJECT-DROP/,
  );
});
test("missing group and cycle", () => {
  expect(() => apply({}, {})).toThrow();
  expect(() =>
    apply({ ...base, "proxy-groups": [{ name: "PROXY", proxies: ["PROXY"] }] }),
  ).toThrow(/cycle/);
  expect(() => apply({ ...base, rules: [] })).toThrow(/fallback/);
  expect(() => apply({ ...base, "proxy-groups": [{ name: "PROXY" }] })).toThrow(
    /empty/,
  );
});
test.each(["", "DIRECT", "a,b", "foo\nMATCH", "$bad"])(
  "bad group %s",
  (group) => expect(() => gen({ group })).toThrow(),
);
test.each([
  "http://insecure.invalid",
  "https://user:pass@example.invalid",
  "file:///private",
  "",
])("bad provider %s", (url) =>
  expect(() => gen({ mode: "profile", url })).toThrow(),
);
test("local URL never in overlay", () =>
  expect(gen({ url: "PRIVATE" }).body).not.toContain("PRIVATE"));
test("stash arguments", () => {
  const c = parse(gen({ client: "stash", group: "🚀 线路" }).body);
  expect(c.arguments.exit.default).toBe("🚀 线路");
  expect(c.rules).toContain("DOMAIN-SUFFIX,openai.com,$" + "{args.exit}");
  expect(c.rules.some((r: string) => r.startsWith("MATCH,"))).toBe(false);
});
test("DNS bootstrap and Wi-Fi", () => {
  const c = apply(
    { ...base, dns: { "fake-ip-filter": ["+.local"] } },
    { wifi: true, dns: true },
  );
  expect(c.dns["fake-ip-filter"]).toContain("+.local");
  expect(c.dns["fake-ip-filter"]).toContain(
    "epdg.epc.mnc001.mcc530.pub.3gppnetwork.org",
  );
  expect(
    c.dns["proxy-server-nameserver"].every((s: string) => /^\d+\./.test(s)),
  ).toBe(true);
  expect(c.dns.nameserver.join()).not.toMatch(/localhost|127\.0\.0\.1/);
});
test.each(["stash", "flclash"] as const)("standalone %s", (client) => {
  for (const advanced of [true, false])
    for (const remote of ["", "https://example.invalid/beta"]) {
      const c = parse(gen({ client, mode: "profile", advanced, remote }).body);
      expect(c.rules.at(-1)).toBe("MATCH,🌐 主代理");
      expect(c["proxy-groups"]).toHaveLength(advanced ? 4 : 1);
      for (const g of c["proxy-groups"])
        expect(c["proxy-providers"][g.use[0]]).toBeTruthy();
      for (const r of c.rules)
        if (r.startsWith("RULE-SET,")) {
          const p = c["rule-providers"][r.split(",")[1]];
          expect(p.url.startsWith(remote + "/rules/")).toBe(true);
          expect(
            parse(read("rules/" + p.url.split("/").pop())).payload.length,
          ).toBeGreaterThan(0);
        }
    }
});
test("protect remote resources", () => {
  const remote = "https://example.invalid/release";
  expect(() =>
    apply({ ...base, "rule-providers": { "nr-global": {} } }, { remote }),
  ).toThrow(/conflict/);
  expect(apply(base, { remote })["rule-providers"]["nr-direct"].interval).toBe(
    86400,
  );
});
test("Stash replaces DNS arrays only when requested", () => {
  const x = gen({ client: "stash", dns: true, wifi: true }).body;
  expect(x.match(/#!replace/g)).toHaveLength(5);
  expect(parse(x).dns["fake-ip-filter"]).toContain(
    "epdg.epc.mnc001.mcc530.pub.3gppnetwork.org",
  );
  expect(parse(gen({ client: "stash" }).body).dns).toBeUndefined();
});
test("no implicit devices or broad matches in profile", () => {
  for (const client of ["stash", "flclash"] as const) {
    const doc = parse(gen({ client, mode: "profile" }).body);
    expect(doc.tun).toBeUndefined();
    expect(doc.dns).toBeUndefined();
    expect(doc.rules).not.toContain("DOMAIN-SUFFIX,cn,DIRECT");
    expect(doc.rules).not.toContain("DOMAIN-SUFFIX,cloudfront.net,🌐 主代理");
    expect(doc.rules).not.toContain("DOMAIN-SUFFIX,ad.doubleclick.net,REJECT");
  }
});
test("channel metadata is consistent", () => {
  const js = read("flclash/main.js");
  const stash = parse(read("stash/network.stoverride"));
  if (manifest.channel === "offline") {
    expect(stash["rule-providers"]).toBeUndefined();
    expect(js).not.toContain("raw.githubusercontent.com");
  } else {
    const root =
      "https://raw.githubusercontent.com/" +
      process.env.GITHUB_REPOSITORY +
      "/" +
      manifest.channel +
      "/rules/";
    for (const k of ["direct", "global"]) {
      expect(stash["rule-providers"]["nr-" + k].url).toBe(root + k + ".yaml");
      expect(js).toContain(root + k + ".yaml");
    }
  }
});
