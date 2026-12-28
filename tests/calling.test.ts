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
    /^stash\/(standard|filtered)[.-]/.test(f),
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
      expect(g.proxies).toEqual(["⛔ REJECT", "🟢 DIRECT", ...slots]);
      expect(g.use).toBeUndefined();
      expect(g["include-all-proxies"]).toBeUndefined();
      expect(g["include-all-providers"]).toBeUndefined();
    }
    // Follow the actual selection graph, including aliases, in a clean profile.
    const byName = new Map<string, string[]>(
      groups.map((g: any) => [g.name, g.proxies]),
    );
    const main = "🌐 主节点",
      leaf = slots[0];
    const resolve = (
      key: string,
      picks: Record<string, string> = {},
    ): string => {
      const options = byName.get(key);
      if (!options) return key;
      const pick = picks[key] ?? options[0];
      if (!options.includes(pick)) throw Error("Not selectable: " + pick);
      return resolve(pick, picks);
    };
    const locked = "⛔ REJECT";
    expect(byName.get(main)?.[0]).toBe(locked);
    expect(byName.get(main)?.slice(-slots.length)).toEqual(slots);
    const products = names.filter((n) => n.includes(" 平台 | "));
    expect(products).toHaveLength(50);
    const shared = names.filter((n) => n.includes(" 策略 | "));
    expect(shared).toHaveLength(/strategies|策略/.test(file) ? 20 : 0);
    for (const g of groups) {
      const name = g.name;
      if (name === "🟢 DIRECT") continue;
      expect(resolve(name)).toBe("REJECT");
      if (name === locked) continue;
      if (
        name === main ||
        name.startsWith("📞") ||
        name.startsWith("🌐 地区") ||
        slots.includes(name)
      )
        expect(g.proxies[0]).toBe(locked);
      else {
        expect(g.proxies[0]).toBe(main);
        expect(resolve(name, { [main]: leaf })).toBe("REJECT");
        if (js)
          expect(resolve(name, { [main]: leaf, [leaf]: "US01" })).toBe("US01");
      }
      if (!products.includes(name))
        expect(g.proxies.some((n: string) => shared.includes(n))).toBe(false);
      if (name.startsWith("📞") && js)
        expect(resolve(name, { [main]: leaf, [leaf]: "US01" })).toBe("REJECT");
    }
    for (const region of names.filter((n) => n.startsWith("🌐 地区"))) {
      expect(resolve(main, { [main]: region })).toBe("REJECT");
    }
    const rules: string[] = doc.rules;
    // Pin both tail and target so a broad UDP / port override cannot pass
    // merely because it also ends in the default REJECT path.
    expect(
      rules.filter((s) => /^(AND|PROTOCOL|NETWORK|DST-PORT),/.test(s)),
    ).toEqual([]);
    const directUrl = "https://connect.rom.miui.com/generate_204";
    expect(
      groups.filter((g: any) => g.url).map((g: any) => [g.name, g.url]),
    ).toEqual(js ? [["🟢 DIRECT", directUrl]] : []);
    expect(doc["test-url"]).toBeUndefined();
    const mainland = [
      "www.apple.com.cn",
      "login.partner.microsoftonline.cn",
      "login.chinacloudapi.cn",
      "mooncake.ecs.office.com",
    ];
    for (const h of mainland) {
      const index = rules.indexOf("DOMAIN," + h + ",DIRECT");
      expect(index).toBeGreaterThan(0);
      expect(index).toBeLessThan(
        rules.findIndex((r) => r.includes(" 平台 | ")),
      );
      expect(doc.dns["nameserver-policy"][h]).toEqual([
        "223.5.5.5",
        "119.29.29.29",
      ]);
    }
    for (const h of ["local", "localhost", "home.arpa"]) {
      expect(rules).toContain("DOMAIN-SUFFIX," + h + ",DIRECT");
      expect(doc.dns["nameserver-policy"]["+." + h]).toEqual(["system"]);
    }
    const direct = new Set<string>([
      ...mainland,
      "local",
      "localhost",
      "home.arpa",
      "nr-direct",
      "nr-cn-ipv4",
      "nr-cn-ipv6",
      "223.5.5.5/32",
      "119.29.29.29/32",
      "10.0.0.0/8",
      "127.0.0.0/8",
      "172.16.0.0/12",
      "192.168.0.0/16",
      "169.254.0.0/16",
      "224.0.0.0/4",
      "::1/128",
      "fc00::/7",
      "fe80::/10",
      "ff00::/8",
    ]);
    for (const k of ["direct", "ipv4", "ipv6"])
      for (const d of parse(read("rules/" + k + ".yaml")).payload)
        direct.add(d.replace(/^\+\./, ""));
    const unexpected = rules.filter((rule) => {
      const [kind, value, simpleTarget] = rule.split(",");
      const target =
        kind === "AND" ? rule.slice(rule.lastIndexOf(",") + 1) : simpleTarget;
      if (kind === "MATCH")
        return value !== "🐟 漏网之鱼" || resolve(value) !== "REJECT";
      if (target === "DIRECT") return !direct.has(value);
      return shared.includes(target) || resolve(target) !== "REJECT";
    });
    expect(unexpected).toEqual([]);
    expect(rules.at(-1)).toBe("MATCH,🐟 漏网之鱼");
    const servers = ["https://1.1.1.1/dns-query", "https://1.0.0.1/dns-query"];
    const dns = doc.dns;
    const via = (name: string) =>
      js
        ? servers.map((u) => u + "#" + encodeURIComponent(name))
        : [servers[name === "🐟 漏网之鱼" ? 1 : 0]];
    expect(dns.nameserver).toEqual(via("🐟 漏网之鱼"));
    expect(
      rules.filter((r) => /^IP-CIDR,1[.](1[.]1[.]1|0[.]0[.]1)\//.test(r)),
    ).toEqual(
      js
        ? []
        : [
            "IP-CIDR,1.1.1.1/32,🌐 主节点,no-resolve",
            "IP-CIDR,1.0.0.1/32,🐟 漏网之鱼,no-resolve",
          ],
    );
    const missing = rules.filter((r) => {
      const [kind, domain, group] = r.split(",");
      if (!["DOMAIN-SUFFIX", "RULE-SET"].includes(kind)) return false;
      const key = (kind === "RULE-SET" ? "rule-set:" : "+.") + domain;
      const policy = dns["nameserver-policy"][key];
      if (group === "REJECT") return js && policy?.[0] !== "rcode://refused";
      if (group === "DIRECT") return false;
      return JSON.stringify(policy) !== JSON.stringify(via(group));
    });
    expect(missing).toEqual([]);
    // Model the actual Stash selector graph, including provider-backed slots.
    // Appended node names stand in for nodes imported by the client.
    if (!js) {
      byName.set(leaf, [...byName.get(leaf)!, "US01"]);
      byName.set(slots[1], [...byName.get(slots[1])!, "HK01"]);
      byName.set(slots[2], [...byName.get(slots[2])!, "JP01"]);
      const fallback = "🐟 漏网之鱼";
      const google = names.find((n) => n.endsWith(" 平台 | Google"))!;
      const openai = names.find((n) => n.endsWith(" 平台 | OpenAI"))!;
      const target = (prefix: string) =>
        rules
          .find((r) => r.startsWith(prefix))!
          .slice(prefix.length)
          .split(",")[0];
      const localDnsRoute = (urls: string[]) =>
        target("IP-CIDR," + new URL(urls[0]).hostname + "/32,");
      for (const [next, expected] of [
        [slots[1], "HK01"],
        ["🟢 DIRECT", "DIRECT"],
        [locked, "REJECT"],
      ]) {
        const picks = {
          [main]: leaf,
          [leaf]: "US01",
          [slots[1]]: "HK01",
          [slots[2]]: "JP01",
          [openai]: slots[2],
          [fallback]: next,
        };
        expect(resolve(target("MATCH,"), picks)).toBe(expected);
        expect(resolve(localDnsRoute(dns.nameserver), picks)).toBe(expected);
        expect(resolve(target("DOMAIN-SUFFIX,google.com,"), picks)).toBe(
          "US01",
        );
        expect(resolve(target("DOMAIN-SUFFIX,openai.com,"), picks)).toBe(
          "JP01",
        );
        expect(resolve("🌍 海外平台", picks)).toBe("US01");
        expect(resolve(google, picks)).toBe("US01");
        for (const k of ["+.google.com", "+.openai.com"])
          expect(
            resolve(localDnsRoute(dns["nameserver-policy"][k]), picks),
          ).toBe("US01");
        expect(resolve("📞 通话 | Tello", picks)).toBe("REJECT");
      }
    }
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
