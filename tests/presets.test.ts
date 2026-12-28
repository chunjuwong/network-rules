import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { parse } from "yaml";
const read = (path: string) => readFileSync("dist/" + path, "utf8");
const files = Object.keys(JSON.parse(read("manifest.json")).files);
const guide = readFileSync("docs/install.md", "utf8");
const script = (title: string) => {
  const path = "flclash/Network Rules · " + title + ".js";
  expect(files).toContain(path);
  expect(guide).toContain(encodeURIComponent(path.slice(8)));
  return runInNewContext(
    read(path) + ";main({proxies:[{name:'🇺🇸 美国家宽 02',type:'socks5'}]})",
    {},
    { timeout: 3000 },
  );
};
test("eight scripts and no legacy aliases", () => {
  expect(
    files.filter((p) => p.startsWith("flclash/Network Rules")),
  ).toHaveLength(8);
  expect(files).not.toContain("stash/regions.stoverride");
  expect(files).not.toContain("flclash/managed.js");
});
for (const [k, title] of [
  ["managed", "业务版"],
  ["filtered", "过滤版"],
]) {
  for (const regional of [false, true]) {
    const label = title + (regional ? "带地区" : "（精简）");
    test(
      label + " preserves classification and only removes product choices",
      () => {
        const full = script(title + (regional ? "带平台和地区" : "带平台"));
        const slim = script(label);
        const key = k + "-lite" + (regional ? "-regions" : "");
        const file = "stash/" + key + ".stoverride";
        expect(guide).toContain(file);
        const stash = parse(read(file));
        expect(stash.name).toBe("Network Rules · " + label);
        const slots = Array.from(
          { length: regional ? 5 : 10 },
          (_, i) => "🎯 节点 | 自定义 " + String(i + 1).padStart(2, "0"),
        );
        expect(stash["proxy-groups"]).toHaveLength(
          7 + slots.length + (regional ? 50 : 0),
        );
        expect(slim["proxy-groups"].map((g: any) => g.name)).toEqual([
          "🌐 主节点",
          "🌍 海外平台",
          "🐟 漏网之鱼",
          "📞 通话 | Tello",
          "📞 通话 | One NZ",
          ...(regional ? ["🌐 地区 | 🇺🇸 美国"] : []),
          ...slots,
          "🟢 DIRECT",
          "⛔ REJECT",
        ]);
        expect(slim.dns).toEqual(full.dns);
        const expected = full.rules.map((r: string) =>
          r.replace(/,[^,]+ 平台 \| [^,]+$/, ",🌍 海外平台"),
        );
        expect(slim.rules).toEqual(expected);
        expect(stash.rules).toEqual(expected);
        expect(expected).toContain("DOMAIN-SUFFIX,apple.com,🌍 海外平台");
        if (process.env.CHANNEL) {
          const provider = parse(read("stash/" + key + "-provider.stoverride"));
          expect(provider.rules).toEqual(stash.rules);
          expect(
            provider["proxy-groups"].every((g: any) =>
              /^(🎯 节点|🌐 地区)/.test(g.name)
                ? g.use?.[0] === "nr-user-nodes"
                : !g.use,
            ),
          ).toBe(true);
        }
      },
    );
  }
}
