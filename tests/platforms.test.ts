import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
import { platforms, strategies } from "../src/platforms.ts";
const plain = (n: string) =>
  n.replace(/^\S+ 平台 \| /u, "").replace(" 策略 | ", " ");
const read = (p: string) => readFileSync("dist/" + p, "utf8");
const node = {
  name: "Demo",
  type: "socks5",
  server: "example.invalid",
  port: 1080,
};
for (const version of ["managed", "filtered"]) {
  const script =
    read(
      "flclash/Network Rules · " +
        (version === "managed" ? "业务版" : "过滤版") +
        "带平台.js",
    ) + "\nmain({proxies:[node]})";
  const doc = runInNewContext(script, { node });
  const stash = parse(read("stash/" + version + "-platforms.stoverride"));
  test(version + " selectors never attach category rules", () => {
    expect(strategies.length).toBe(21);
    expect(Object.keys(platforms).length).toBe(561);
    const selectors = doc["proxy-groups"];
    expect(selectors.length).toBe(585);
    expect(selectors.map((g: any) => plain(g.name))).toEqual([
      "🌐 主代理",
      ...strategies,
      "🌍 其他海外服务",
      "🐟 漏网之鱼",
      ...Object.keys(platforms).sort((a, b) =>
        a.localeCompare(b, "en", {
          numeric: true,
          sensitivity: "base",
          ignorePunctuation: true,
        }),
      ),
    ]);
    expect(selectors.some((g: any) => g.name === "🍎 平台 | Apple")).toBe(true);
    expect(selectors.some((g: any) => g.name === "🤖 策略 | 人工智能")).toBe(
      true,
    );
    const names = selectors.slice(24).map((g: any) => plain(g.name));
    expect(names.slice(0, 7)).toEqual([
      "1Password",
      "2degrees",
      "2FAS",
      "2K",
      "3HK",
      "9eSIM",
      "17TRACK",
    ]);
    expect(names.indexOf("GitHub")).toBeLessThan(names.indexOf("Google"));
    expect(names.indexOf("OpenAI")).toBeLessThan(names.indexOf("xAI"));
    expect(selectors.slice(24, 27).map((g: any) => g.name)).toEqual([
      "🔑 平台 | 1Password",
      "📡 平台 | 2degrees",
      "🔐 平台 | 2FAS",
    ]);
    for (const group of selectors.slice(24)) {
      expect(group.name).toMatch(/^\p{Extended_Pictographic}\S* /u);
      expect(group.icon).toMatch(/^data:image\/svg\+xml;base64,/);
      const svg = Buffer.from(group.icon.split(",")[1], "base64").toString();
      expect(svg).toContain("<path");
      expect(svg).not.toMatch(/href|<script|<text/);
    }
    for (const [i, g] of selectors.entries()) {
      const s = stash["proxy-groups"][i];
      expect(s.name).toBe(g.name);
      expect(s["include-all-proxies"]).toBe(true);
      expect(s["include-all-providers"]).toBe(true);
      const path =
        i === 0
          ? []
          : [
              "🌐 主代理",
              ...(platforms[plain(s.name)]?.via.map((n) =>
                n.replace(" ", " 策略 | "),
              ) ?? []),
            ];
      expect(s.proxies).toEqual(i === 0 ? ["REJECT"] : path);
      expect(g.proxies).toEqual([...path, node.name]);
    }
    for (const rule of doc.rules)
      expect(strategies).not.toContain(plain(rule.split(",")[2] ?? ""));
    expect(doc.rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    expect(doc.rules.some((r: string) => r.endsWith(",🌍 其他海外服务"))).toBe(
      true,
    );
    expect(() =>
      runInNewContext(script, { node: { ...node, name: "🔎 平台 | Google" } }),
    ).toThrow();
  });
  test(version + " longest suffix wins and all products reachable", () => {
    const rules = doc.rules
      .filter((s: string) => s.startsWith("DOMAIN-SUFFIX,"))
      .map((s: string) => s.split(","));
    const route = (host: string) =>
      rules.find(
        ([, d]: string[]) => host === d || host.endsWith("." + d),
      )?.[2];
    for (const [name, p] of Object.entries(platforms))
      for (const d of p.domains)
        expect(route(d)).toBe(
          doc["proxy-groups"][
            stash["proxy-groups"].findIndex((g: any) => plain(g.name) === name)
          ].name,
        );
    for (const d of ["gemini.google.com", "www.youtube.com", "gmail.com"])
      expect(route(d)).toBe("🔎 平台 | Google");
    expect(route("console.aws.amazon.com")).toBe("☁️ 平台 | AWS");
    expect(route("shop.amazon.com")).toBe("🛒 平台 | Amazon");
    expect(route("notgoogle.com")).not.toBe("🔎 平台 | Google");
    expect(route("global.cainiao.com")).not.toBe("Cainiao International");
  });
}
