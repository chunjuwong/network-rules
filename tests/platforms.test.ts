import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
import { platforms, strategies } from "../src/platforms.ts";
const plain = (n: string) =>
  n?.replace(/^\S+ (?=.+)/u, (prefix) =>
    /^\p{Extended_Pictographic}/u.test(prefix) &&
    Object.hasOwn(platforms, n.slice(prefix.length))
      ? ""
      : prefix,
  );
const read = (p: string) => readFileSync("dist/" + p, "utf8");
const node = {
  name: "Demo",
  type: "socks5",
  server: "example.invalid",
  port: 1080,
};
for (const version of ["managed", "filtered"]) {
  const script =
    read("flclash/" + version + ".js") + "\nmain({proxies:[node]})";
  const doc = runInNewContext(script, { node });
  const stash = parse(read("stash/" + version + ".stoverride"));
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
      "🔑 1Password",
      "📡 2degrees",
      "🔐 2FAS",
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
      expect(s.name).toBe(plain(g.name));
      expect(s["include-all-proxies"]).toBe(true);
      expect(s["include-all-providers"]).toBe(true);
      const path =
        i === 0 ? [] : ["🌐 主代理", ...(platforms[s.name]?.via ?? [])];
      expect(s.proxies).toEqual(i === 0 ? ["REJECT"] : path);
      expect(g.proxies).toEqual([...path, node.name]);
    }
    for (const rule of doc.rules)
      expect(strategies).not.toContain(rule.split(",")[2]);
    expect(doc.rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    expect(doc.rules.some((r: string) => r.endsWith(",🌍 其他海外服务"))).toBe(
      true,
    );
    expect(() =>
      runInNewContext(script, { node: { ...node, name: "🔎 Google" } }),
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
            stash["proxy-groups"].findIndex((g: any) => g.name === name)
          ].name,
        );
    for (const d of ["gemini.google.com", "www.youtube.com", "gmail.com"])
      expect(route(d)).toBe("🔎 Google");
    expect(route("console.aws.amazon.com")).toBe("☁️ AWS");
    expect(route("shop.amazon.com")).toBe("🛒 Amazon");
    expect(route("notgoogle.com")).not.toBe("🔎 Google");
    expect(route("global.cainiao.com")).not.toBe("Cainiao International");
  });
}
