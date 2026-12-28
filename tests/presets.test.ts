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
  const page = read("index.html");
  const entries = files.filter(
    (p) =>
      p.startsWith("flclash/Network Rules") ||
      (/^stash\/(standard|filtered)[.-]/.test(p) &&
        !p.endsWith("-provider.stoverride")),
  );
  expect(entries).toHaveLength(16);
  for (const p of entries) expect(page.includes(p), p).toBe(true);
  expect(
    files.some((p) =>
      /业务版|带平台|精简|\/managed[.-]|flclash\/(standard|filtered)\.js/.test(
        p,
      ),
    ),
  ).toBe(false);
});
for (const [k, title] of [
  ["standard", "标准版"],
  ["filtered", "过滤版"],
]) {
  for (const regional of [false, true]) {
    const label = title + (regional ? "带地区" : "");
    test(
      label + " preserves classification and only removes shared strategies",
      () => {
        const full = script(title + (regional ? "带策略和地区" : "带策略"));
        const slim = script(label);
        const key = k + (regional ? "-regions" : "");
        const file = "stash/" + key + ".stoverride";
        expect(guide).toContain(file);
        const stash = parse(read(file));
        expect(stash.name).toBe("Network Rules · " + label);
        const slots = Array.from(
          { length: regional ? 5 : 10 },
          (_, i) => "🎯 节点 | 自定义 " + String(i + 1).padStart(2, "0"),
        );
        expect(stash["proxy-groups"]).toHaveLength(
          57 + slots.length + (regional ? 50 : 0),
        );
        expect(slim["proxy-groups"].map((g: any) => g.name)).toEqual([
          "🌐 主节点",
          "🌍 海外平台",
          "🐟 漏网之鱼",
          "📞 通话 | Tello",
          "📞 通话 | One NZ",
          ...full["proxy-groups"]
            .filter((g: any) => g.name.includes(" 平台 | "))
            .map((g: any) => g.name),
          ...(regional ? ["🌐 地区 | 🇺🇸 美国"] : []),
          ...slots,
          "🟢 DIRECT",
          "⛔ REJECT",
        ]);
        expect(slim.dns).toEqual(full.dns);
        const expected = full.rules;
        expect(slim.rules).toEqual(expected);
        expect(
          stash.rules.filter(
            (r: string) => !/^IP-CIDR,1[.](1[.]1[.]1|0[.]0[.]1)\//.test(r),
          ),
        ).toEqual(expected);
        expect(expected).toContain("DOMAIN-SUFFIX,apple.com,🍎 平台 | Apple");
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
