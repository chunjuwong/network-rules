import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { runInNewContext } from "node:vm";
const read = (f: string) => readFileSync("dist/" + f, "utf8");
const files = Object.keys(JSON.parse(read("manifest.json")).files);
const gateways = [
  ["Tello", "epdg.epc.mnc260.mcc310.pub.3gppnetwork.org"],
  ["Tello", "ss.epdg.epc.mnc260.mcc310.pub.3gppnetwork.org"],
  ["Tello", "ss.epdg.epc.geo.mnc260.mcc310.pub.3gppnetwork.org"],
  ["One NZ", "epdg.epc.mnc001.mcc530.pub.3gppnetwork.org"],
];
for (const file of files.filter(
  (f) =>
    f.startsWith("flclash/Network Rules") ||
    /^stash\/(managed|filtered)-/.test(f),
)) {
  test(file + " precise call gateways, leaf nodes, acyclic groups", () => {
    const js = file.endsWith(".js");
    const doc = js
      ? runInNewContext(read(file) + ";main(input)", {
          input: {
            proxies: [
              { name: "US01", type: "socks5" },
              { name: "NZ02", type: "socks5" },
            ],
            "proxy-providers": {
              other: { type: "http", url: "https://example.invalid/nodes" },
            },
          },
        })
      : parse(read(file));
    const groups = doc["proxy-groups"],
      names: string[] = groups.map((g: any) => g.name);
    expect(names.slice(0, 5)).toEqual([
      "🌐 主节点",
      "🌍 海外平台",
      "🐟 漏网之鱼",
      "📞 通话 | Tello",
      "📞 通话 | One NZ",
    ]);
    expect(new Set(names).size).toBe(names.length);
    const slots = names.filter((n) => n.startsWith("🎯 节点 | 自定义 "));
    expect(slots).toHaveLength(/regions|地区/.test(file) ? 5 : 10);
    expect(groups.at(-2)).toMatchObject({
      name: "🟢 DIRECT",
      proxies: ["DIRECT"],
    });
    expect(groups.at(-1)).toMatchObject({
      name: "⛔ REJECT",
      proxies: ["REJECT"],
    });
    if (js) {
      for (const g of groups.slice(-2)) {
        expect(g.icon).toMatch(/^data:image\/svg\+xml;base64,/);
        const svg = Buffer.from(g.icon.split(",")[1], "base64").toString();
        expect(svg).toContain("<path");
        expect(svg).not.toMatch(/<script|href/);
      }
      expect(groups.at(-1).icon).not.toBe(groups.at(-2).icon);
    }
    const done = new Set(["REJECT", "DIRECT", "US01", "NZ02"]);
    const visit = (name: string, stack: string[]) => {
      if (done.has(name)) return;
      if (stack.includes(name)) throw Error(stack.join(" -> ") + name);
      const g = groups[names.indexOf(name)];
      if (!g) throw Error("Dangling reference: " + name);
      for (const n of g.proxies ?? []) visit(n, [...stack, name]);
      done.add(name);
    };
    for (const n of names) visit(n, []);
    for (const g of groups.slice(3, 5)) {
      expect(g.proxies).toEqual(["🟢 DIRECT", ...slots]);
      expect(g.use).toBeUndefined();
      expect(g["include-all-proxies"]).toBeUndefined();
      expect(g["include-all-providers"]).toBeUndefined();
    }
    const rules: string[] = doc.rules;
    const firstBlock = rules.findIndex((s) => s.endsWith(",REJECT"));
    const entries = rules.filter((s) => s.includes("3gppnetwork.org"));
    expect(entries).toHaveLength(4);
    expect(doc.dns["fake-ip-filter"]).toEqual(gateways.map(([, h]) => h));
    for (const [carrier, host] of gateways) {
      const r = "DOMAIN," + host + ",📞 通话 | " + carrier;
      expect(entries).toContain(r);
      if (firstBlock >= 0) expect(rules.indexOf(r)).toBeLessThan(firstBlock);
      expect(doc.dns["nameserver-policy"][host]).toEqual([
        "223.5.5.5",
        "119.29.29.29",
      ]);
    }
    expect(
      rules.some(
        (r) => r.includes("DST-PORT,500") || r.includes("DST-PORT,4500"),
      ),
    ).toBe(false);
    expect(rules.filter((r) => r.includes(",📞 通话 | "))).toEqual(entries);
    for (const host of ["one.nz", "tello.com"])
      expect(
        rules.find((r) => r.startsWith("DOMAIN-SUFFIX," + host + ",")),
      ).not.toContain("📞");
  });
}
