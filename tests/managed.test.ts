import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { runInNewContext } from "node:vm";
const read = (f: string) => readFileSync("dist/" + f, "utf8");
const manifest = JSON.parse(read("manifest.json"));
const remote = manifest.channel !== "offline";
const nodes = [
  { name: "A", type: "socks5", server: "example.invalid", port: 1080 },
];
const sample = {
  proxies: nodes,
  "proxy-groups": [{ name: "vendor", type: "select", proxies: ["REJECT"] }],
  "rule-providers": { vendor: {} },
  rules: ["DOMAIN-SUFFIX,google.com,REJECT", "MATCH,REJECT"],
  hosts: { "google.com": "0.0.0.0" },
  dns: { fallback: ["system"] },
  mode: "direct",
  "sub-rules": { legacy: ["MATCH,REJECT"] },
};
function apply(name: string, input: object) {
  const js = read(
    "flclash/Network Rules · " +
      (name === "standard" ? "标准版" : "过滤版") +
      "带策略.js",
  );
  return runInNewContext(js + "\nmain(input)", { input }, { timeout: 3000 });
}
for (const name of ["standard", "filtered"]) {
  test(name + " rebuilds a clean profile from nodes", () => {
    const x = apply(name, sample);
    expect(x.mode).toBe("rule");
    expect(x.proxies).toEqual(nodes);
    expect(x.hosts).toBeUndefined();
    expect(x["sub-rules"]).toBeUndefined();
    expect(x["rule-providers"]?.vendor).toBeUndefined();
    expect(x.dns.fallback).toBeUndefined();
    expect(x.rules.some((r: string) => r.includes("google.com,REJECT"))).toBe(
      false,
    );
    expect(x.rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    expect(x["proxy-groups"].slice(0, 1)).toEqual([
      {
        name: "🌐 主节点",
        type: "select",
        proxies: [
          "⛔ REJECT",
          ...Array.from(
            { length: 10 },
            (_, i) => "🎯 节点 | 自定义 " + String(i + 1).padStart(2, "0"),
          ),
        ],
      },
    ]);
    expect(apply(name, x)).toEqual(x);
    expect(sample.rules[1]).toBe("MATCH,REJECT");
  });
  test(name + " preserves provider-only and mixed sources", () => {
    for (const proxies of [[], nodes]) {
      const x = apply(name, {
        proxies,
        "proxy-providers": {
          External: { type: "http", url: "https://example.invalid/nodes" },
        },
      });
      expect(x["proxy-groups"].at(-3).use).toEqual(["External"]);
      expect(x["proxy-groups"].at(-3).proxies ?? []).toEqual([
        "⛔ REJECT",
        ...proxies.map((n) => n.name),
      ]);
    }
  });
  test(name + " Stash replacement directives and cross-client parity", () => {
    const s = read("stash/" + name + "-strategies.stoverride");
    for (const key of [
      "proxy-groups",
      "rules",
      "dns",
      "hosts",
      "rule-providers",
    ])
      expect(s).toMatch(new RegExp("^" + key + ":( \\{\\})? #!replace$", "m"));
    const x = parse(s),
      y = apply(name, sample);
    expect(
      x.rules.filter(
        (r: string) => !/^IP-CIDR,1[.](1[.]1[.]1|0[.]0[.]1)\//.test(r),
      ),
    ).toEqual(y.rules);
    expect(x["proxy-groups"][0].proxies[0]).toBe("⛔ REJECT");
    expect(x.dns["follow-rule"]).toBe(true);
    expect(y.dns["respect-rules"]).toBe(true);
    expect(x.rules.some((r: string) => r.endsWith(",REJECT"))).toBe(
      name === "filtered",
    );
    for (const k of ["proxies", "proxy-providers", "arguments"])
      expect(x[k]).toBeUndefined();
    for (const r of x.rules)
      if (r.startsWith("RULE-SET,")) {
        const key = r.split(",")[1];
        const p = x["rule-providers"][key];
        expect(p.interval).toBe(86400);
        expect(p.url).toBe(y["rule-providers"][key].url);
        expect(manifest.files["rules/" + p.url.split("/").pop()]).toBeTruthy();
      }
  });
}
test("fail closed for empty or colliding static node names", () => {
  for (const proxies of [
    [],
    [...nodes, ...nodes],
    [{ name: "🌐 主节点" }],
    [{ name: "⛔ REJECT" }],
    [{ name: "📞 通话 | Tello" }],
    [{ name: "🎯 节点 | 自定义 01" }],
    [{ name: "bypass", type: "direct" }],
  ]) {
    const locked = apply("standard", { proxies });
    expect(locked.proxies).toBeUndefined();
    expect(locked["proxy-groups"][0].proxies[0]).toBe("⛔ REJECT");
  }
});
test("keep intact multi-hop chains; reject cycles, missing hops and reserved names", () => {
  const via = (name: string, hop: string) => ({
    ...nodes[0],
    name,
    "dialer-proxy": hop,
  });
  const remote = { type: "http", url: "https://example.invalid/nodes" };
  const good = {
    proxies: [via("C", "B"), via("B", "A"), ...nodes],
    "proxy-providers": { source: { ...remote, proxy: "C" } },
  };
  const applied = apply("standard", good);
  expect(applied.proxies).toEqual(good.proxies);
  expect(applied["proxy-providers"]).toEqual(good["proxy-providers"]);
  for (const input of [
    { proxies: [via("A", "vendor")] },
    { proxies: [via("A", "A")] },
    { proxies: [via("A", "B"), via("B", "A")] },
    { proxies: [via("A", "🌐 主节点")] },
    ...["COMPATIBLE", "PASS-RULE", "REJECT-200"].map((name) => ({
      proxies: [{ ...nodes[0], name }],
    })),
    { "proxy-providers": { default: remote } },
    { "proxy-providers": { source: { ...remote, proxy: "vendor" } } },
    {
      "proxy-providers": {
        source: { ...remote, override: { "dialer-proxy": "vendor" } },
      },
    },
  ]) {
    const doc = apply("standard", input);
    expect(doc.proxies).toBeUndefined();
    expect(doc["proxy-providers"]).toBeUndefined();
    expect(doc["proxy-groups"][0].proxies[0]).toBe("⛔ REJECT");
  }
});
test("filter has no intersection with business domains", () => {
  const suffixes = (k: string) =>
    parse(read("rules/" + k + ".yaml")).payload.map((d: string) => d.slice(2));
  const block = suffixes("filter");
  expect(block.length).toBe(manifest.optionalFilter);
  expect(block.length).toBeGreaterThan(300);
  expect(block).toContain("ad.12306.cn");
  for (const d of [
    ...suffixes("global"),
    "ad.weixin.qq.com",
    "ads.google.com",
    "business.facebook.com",
    "analytics.google.com",
    "checkout.stripe.com",
    "accounts.google.com",
    "ads.tiktok.com",
    "ad.doubleclick.net",
  ]) {
    expect(
      block.some(
        (b: string) => d === b || d.endsWith("." + b) || b.endsWith("." + d),
      ),
    ).toBe(false);
  }
  const filtered = apply("filtered", sample);
  const reject = filtered.rules.findIndex((r: string) => r.endsWith(",REJECT"));
  expect(reject).toBeGreaterThan(0);
  expect(reject).toBeLessThan(
    filtered.rules.indexOf(
      remote ? "RULE-SET,nr-direct,DIRECT" : "DOMAIN-SUFFIX,qq.com,DIRECT",
    ),
  );
});
