import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
import { test, expect } from "vitest";
import { regions } from "../src/regions.ts";
const read = (path: string) => readFileSync("dist/" + path, "utf8");
test("enhanced entry does not change vendor groups", () => {
  const source = {
    proxies: ["JP01", "US02"].map((name) => ({ name, type: "socks5" })),
    "proxy-groups": [
      { name: "Original", type: "select", proxies: ["JP01", "US02"] },
      { name: "Video", type: "select", proxies: ["Original"] },
    ],
    rules: ["DOMAIN,example.org,REJECT", "MATCH,Original"],
  };
  const x = run("main", source);
  expect(x["proxy-groups"]).toEqual(source["proxy-groups"]);
  expect(x.rules.at(-1)).toBe("MATCH,Original");
  expect(
    Object.keys(JSON.parse(read("manifest.json")).files).some((p) =>
      p.includes("增强版"),
    ),
  ).toBe(false);
});
const names = [
  "香港 01 | 1x HK",
  "JP02",
  "US-West",
  "火星",
  "SG / JP",
  "🇮🇩 印度尼西亚",
  "澳门 02",
  "🇭🇰 香港",
  "RUSSIA",
  "🇺🇸 美国家宽 02",
  "🌐 地区 | 🇭🇰 香港",
  "LA",
];
const run = (version: string, c: any) =>
  runInNewContext(
    read("flclash/" + version + ".js") + "\nmain(c)",
    { c },
    { timeout: 3000 },
  );
for (const [version, base] of [
  ["标准版", "Network Rules · 标准版带策略"],
  ["过滤版", "Network Rules · 过滤版带策略"],
]) {
  test(version + " optional regions only, ambiguous names stay manual", () => {
    const c = { proxies: names.map((name) => ({ name, type: "socks5" })) };
    const name = "Network Rules · " + version + "带策略和地区";
    const out = run(name, c);
    const orig = run(base, c);
    expect(out.rules).toEqual(orig.rules);
    expect(out.dns).toEqual(orig.dns);
    const groups = out["proxy-groups"];
    const start = groups.findIndex((g: any) => g.name.startsWith("🌐 地区"));
    const end = groups.findIndex((g: any) => g.name.startsWith("🎯 节点"));
    const tail = groups.slice(start, end);
    expect(groups[start - 1].name).toContain(" 策略 | ");
    expect(tail.flatMap((g: any) => g.proxies.slice(1)).sort()).toEqual(
      [...names].sort(),
    );
    expect(
      tail.find((g: any) => g.name === "🌐 地区 | 🇭🇰 香港 · 分组").proxies,
    ).toEqual(["⛔ REJECT", names[0], names[7], names[10]]);
    expect(
      tail.find((g: any) => g.name === "🌐 地区 | 🇺🇸 美国").proxies,
    ).toContain("🇺🇸 美国家宽 02");
    expect(tail.at(-1).proxies).toEqual(["⛔ REJECT", "火星", "SG / JP", "LA"]);
    expect(tail.some((g: any) => g.name === "🌐 地区 | 🇮🇳 印度")).toBe(false);
    expect(groups[0].proxies[0]).toBe("⛔ REJECT");
    expect(groups[end].proxies).toEqual(["⛔ REJECT", ...names]);
    for (const g of groups
      .slice(0, start)
      .filter((g: any) => !g.name.startsWith("📞"))) {
      expect(g.proxies).toContain("🌐 地区 | 🇯🇵 日本");
      expect(g.proxies).not.toContain(names[0]);
    }
    expect(run(name, out)).toEqual(out);
    const p = {
      "proxy-providers": {
        source: { type: "http", url: "https://example.invalid/" },
      },
    };
    const leaves = run(name, p)["proxy-groups"].filter((g: any) => g.use);
    expect(leaves).toHaveLength(5);
    expect(leaves.every((g: any) => g.use[0] === "source")).toBe(true);
  });
}
test("Stash guards regions without nodes", () => {
  const groups = parse(read("stash/standard-strategies-regions.stoverride"))[
    "proxy-groups"
  ];
  const regionGroups = groups.filter((g: any) => g.name.startsWith("🌐 地区"));
  expect(regionGroups).toHaveLength(regions.length);
  for (const g of regionGroups) {
    expect(g.proxies).toEqual(["⛔ REJECT"]);
    expect(new RegExp(g.filter.slice(4), "i").test(g.name)).toBe(true);
  }
});
