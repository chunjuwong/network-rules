import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
import {
  platforms,
  strategies,
  featured,
  productNames,
} from "../src/platforms.ts";
const plain = (n: string) =>
  n.replace(/^\S+ 平台 \| /u, "").replace(" 策略 | ", " ");
const read = (p: string) => readFileSync("dist/" + p, "utf8");
const node = {
  name: "Demo",
  type: "socks5",
  server: "example.invalid",
  port: 1080,
};
for (const version of ["standard", "filtered"]) {
  const script =
    read(
      "flclash/Network Rules · " +
        (version === "standard" ? "标准版" : "过滤版") +
        "带策略.js",
    ) + "\nmain({proxies:[node]})";
  const doc = runInNewContext(script, { node });
  test(version + " has no unreachable inline suffix or duplicate rule", () => {
    const rules: string[] = doc.rules;
    expect(new Set(rules).size).toBe(rules.length);
    const seen = new Set<string>();
    const shadowed = [];
    for (const rule of rules) {
      if (!rule.startsWith("DOMAIN-SUFFIX,")) continue;
      const d = rule.split(",")[1];
      const labels = d.split(".");
      if (labels.some((_, i) => seen.has(labels.slice(i).join("."))))
        shadowed.push(d);
      seen.add(d);
    }
    expect(shadowed).toEqual([]);
  });
  const stash = parse(read("stash/" + version + "-strategies.stoverride"));
  test(version + " selectors never attach category rules", () => {
    expect(strategies.length).toBe(20);
    expect(Object.keys(platforms).length).toBe(561);
    const selectors = doc["proxy-groups"];
    const slots = Array.from(
      { length: 10 },
      (_, i) => "🎯 节点 | 自定义 " + String(i + 1).padStart(2, "0"),
    );
    const actions = ["🟢 DIRECT", "⛔ REJECT"];
    expect(selectors.map((g: any) => plain(g.name))).toEqual([
      "🌐 主节点",
      "🌍 海外平台",
      "🐟 漏网之鱼",
      "📞 通话 | Tello",
      "📞 通话 | One NZ",
      ...[...featured].sort((a, b) =>
        a.localeCompare(b, "en", {
          numeric: true,
          sensitivity: "base",
          ignorePunctuation: true,
        }),
      ),
      ...strategies,
      ...slots,
      ...actions,
    ]);
    expect(selectors.some((g: any) => g.name === "🍎 平台 | Apple")).toBe(true);
    expect(selectors.some((g: any) => g.name === "🤖 策略 | 人工智能")).toBe(
      true,
    );
    const names = selectors
      .slice(5, 5 + featured.length)
      .map((g: any) => plain(g.name));
    expect(names).toEqual(productNames);
    expect(names).toHaveLength(50);
    expect(names.indexOf("GitHub")).toBeLessThan(names.indexOf("Google"));
    expect(names.indexOf("OpenAI")).toBeLessThan(names.indexOf("xAI"));
    expect(selectors.slice(5, 8).map((g: any) => g.name)).toEqual([
      "🔑 平台 | 1Password",
      "🏢 平台 | Adobe",
      "🛒 平台 | Amazon",
    ]);
    for (const group of selectors.slice(5, 5 + featured.length)) {
      expect(group.name).toMatch(/^\p{Extended_Pictographic}\S* /u);
      expect(group.icon).toMatch(/^data:image\/svg\+xml;base64,/);
      const svg = Buffer.from(group.icon.split(",")[1], "base64").toString();
      expect(svg).toContain("<path");
      expect(svg).not.toMatch(/href|<script|<text/);
    }
    for (const [i, g] of selectors.entries()) {
      const s = stash["proxy-groups"][i];
      expect(s.name).toBe(g.name);
      if (slots.includes(s.name)) {
        expect(s["include-all-proxies"]).toBe(true);
        expect(s["include-all-providers"]).toBe(true);
        expect(s.proxies).toEqual(["⛔ REJECT"]);
        expect(g.proxies).toEqual(["⛔ REJECT", node.name]);
        continue;
      }
      expect(s["include-all-proxies"]).toBeUndefined();
      expect(s["include-all-providers"]).toBeUndefined();
      expect(s.proxies).toEqual(g.proxies);
      if (actions.includes(s.name))
        expect(g.proxies).toEqual([s.name.split(" ")[1]]);
      else if (i === 0) expect(g.proxies).toEqual(["⛔ REJECT", ...slots]);
      else if (i === 3 || i === 4)
        expect(g.proxies).toEqual(["⛔ REJECT", "🟢 DIRECT", ...slots]);
      else
        expect(g.proxies).toEqual([
          "🌐 主节点",
          ...(platforms[plain(s.name)]?.via.map((n) =>
            n.replace(" ", " 策略 | "),
          ) ?? []),
          ...slots,
          ...actions,
        ]);
    }
    for (const rule of doc.rules)
      expect(strategies).not.toContain(plain(rule.split(",")[2] ?? ""));
    expect(doc.rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    expect(doc.rules.some((r: string) => r.endsWith(",🌍 海外平台"))).toBe(
      true,
    );
    expect(
      runInNewContext(script, { node: { ...node, name: "🔎 平台 | Google" } })
        .proxies,
    ).toBeUndefined();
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
          !featured.includes(name)
            ? "🌍 海外平台"
            : doc["proxy-groups"][
                stash["proxy-groups"].findIndex(
                  (g: any) => plain(g.name) === name,
                )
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
