import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { runInNewContext } from "node:vm";
import { generate, type Options } from "../src/engine.ts";
import { lookupAddress } from "../src/address.ts";
import { suggestGroup } from "../src/groups.ts";
const data = JSON.parse(
  readFileSync("dist/index.html", "utf8")
    .split("const data=")[1]
    .split(",base=")[0],
);
const opts: Options = {
  client: "flclash",
  mode: "overlay",
  group: "手选 🌐",
  url: "https://example.invalid/nodes",
  wifi: false,
  geo: true,
  privacy: false,
  advanced: false,
  dns: true,
  remote: "https://example.invalid/beta",
};
const proxy = (name: string) => ({
  name,
  type: "select",
  proxies: ["two", "one"],
});
const nodes = [{ name: "one" }, { name: "two" }];
const sample = {
  proxies: nodes,
  "proxy-groups": [
    { type: "url-test", name: "other", proxies: ["one", "two"] },
    proxy("手选 🌐"),
  ],
  rules: ["MATCH,DIRECT"],
};
const execute = (c: object) =>
  runInNewContext(
    generate(data, { ...opts, auto: true }).body + "\nmain(c)",
    { c },
    { timeout: 3000 },
  );
test("group follows membership when renamed or reordered", () => {
  for (const name of ["线路 A", "North East", "🌐 選択", "Route-01"]) {
    const c = {
      ...sample,
      "proxy-groups": [proxy(name), sample["proxy-groups"][0]].reverse(),
    };
    expect(suggestGroup(c)).toBe(name);
    const result = execute(c);
    expect(result.rules).toContain(
      "IP-CIDR,1.1.1.1/32," + name + ",no-resolve",
    );
    expect(result.rules).toContain("RULE-SET,nr-global," + name);
    expect(result.rules.join()).not.toContain("__NR_EXIT__");
  }
});
test("multiple full groups must be chosen explicitly", () => {
  const c = { ...sample, "proxy-groups": [proxy("A"), proxy("B")] };
  expect(suggestGroup(c)).toBe("");
  expect(() => execute(c)).toThrow(/ambiguous/);
});
test("all providers must be covered", () => {
  const group = { name: "choose", type: "select", use: ["p", "q"] };
  const c = {
    "proxy-providers": { p: {}, q: {} },
    "proxy-groups": [group],
    rules: ["MATCH,DIRECT"],
  };
  expect(suggestGroup(c)).toBe("choose");
  expect(execute(c).rules).toContain("RULE-SET,nr-global,choose");
  group.use = ["q"];
  expect(suggestGroup(c)).toBe("");
});
test("no guesses for missing or excluded nodes", () => {
  for (const group of [
    { ...proxy("a"), proxies: ["one"] },
    { ...proxy("a"), filter: "x" },
    { ...proxy("a"), proxies: ["DIRECT", "one", "two"] },
    { ...proxy("a"), type: "fallback" },
  ])
    expect(suggestGroup({ ...sample, "proxy-groups": [group] })).toBe("");
});
test("enhanced DNS removes competing fallback but retains LAN exclusions", () => {
  const c = execute({
    ...sample,
    dns: {
      fallback: ["system"],
      "fake-ip-filter": ["+.lan"],
      "nameserver-policy": { "abc.test": "system" },
    },
  });
  expect(c.dns["respect-rules"]).toBe(true);
  expect(c.dns.fallback).toBeUndefined();
  expect(c.dns["fake-ip-filter"]).toEqual(["+.lan"]);
  expect(Object.keys(c.dns["nameserver-policy"])).toEqual([
    "rule-set:nr-direct",
  ]);
  expect(c.rules.indexOf("RULE-SET,nr-global,手选 🌐")).toBeLessThan(
    c.rules.indexOf("RULE-SET,nr-cn-ipv4,DIRECT,no-resolve"),
  );
});
test("ordinary DNS preserves the original document", () => {
  const config = {
    ...sample,
    dns: { fallback: ["system"], "nameserver-policy": { lan: "system" } },
  };
  const result = runInNewContext(
    generate(data, { ...opts, dns: false }).body + "\nmain(config)",
    { config },
  );
  expect(result.dns).toEqual(config.dns);
  expect(result.rules.join()).not.toContain("1.1.1.1/32");
});
test("Stash adapter keeps DNS policies and routing together", () => {
  const c = parse(generate(data, { ...opts, client: "stash" }).body);
  expect(c.dns["follow-rule"]).toBe(true);
  expect(c.dns["respect-rules"]).toBeUndefined();
  expect(c.rules).toContain("IP-CIDR,1.0.0.1/32,$" + "{args.exit},no-resolve");
  expect(c.rules).toContain("IP-CIDR,223.5.5.5/32,DIRECT,no-resolve");
  expect(c.dns["nameserver-policy"]["rule-set:nr-direct"]).toEqual([
    "223.5.5.5",
    "119.29.29.29",
  ]);
});
test.each([
  ["1.1.1.1", "主出口"],
  ["2001:250::1", "国内直连"],
  ["1.1.8.1", "国内直连"],
  ["::1", "本地地址"],
  ["2400:cb00::1", "未匹配"],
  ["999.9.8.1", "有效"],
  ["8.8.8.8", "未匹配"],
])("%s lookup", (ip, label) =>
  expect(lookupAddress(ip, data, opts)).toContain(label),
);
test("built distribution includes both address families", () => {
  const c = parse(readFileSync("dist/stash/network.stoverride", "utf8"));
  expect(c.dns["follow-rule"]).toBe(true);
  for (const family of ["ipv4", "ipv6"]) {
    const payload = parse(
      readFileSync("dist/rules/" + family + ".yaml", "utf8"),
    ).payload;
    expect(payload.length).toBeGreaterThan(1000);
    expect(payload).toEqual(data[family]);
  }
});
