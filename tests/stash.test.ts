import { test, expect } from "vitest";
import { readFileSync } from "node:fs";
import { parse } from "yaml";
import { regions } from "../src/regions.ts";
const read = (key: string) =>
  readFileSync(
    "dist/stash/" +
      key.replace(/^(managed|filtered)/, "$1-platforms") +
      ".stoverride",
    "utf8",
  );
for (const key of ["managed", "filtered"]) {
  test(key + " Stash standalone overrides", () => {
    const base = parse(read(key)),
      extended = parse(read(key + "-regions"));
    for (const [id, file] of [
      [key, base],
      [key + "-regions", extended],
    ] as const) {
      for (const k of [
        "proxy-groups",
        "rules",
        "rule-providers",
        "dns",
        "hosts",
      ])
        expect(read(id)).toMatch(
          new RegExp("^" + k + ":( \\{\\})? #!replace$", "m"),
        );
      expect(file.name).toBe(
        "Network Rules · " +
          (key === "managed" ? "业务版" : "过滤版") +
          (id === key ? "带平台" : "带平台和地区"),
      );
      const groups = file["proxy-groups"];
      expect(groups[0].proxies[0]).toBe("🎯 节点 | 自定义 01");
      expect(
        groups.every(
          (g: any) =>
            !!g["include-all-proxies"] === /^(🌐 地区|🎯 节点)/.test(g.name) &&
            !!g["include-all-providers"] ===
              /^(🌐 地区|🎯 节点)/.test(g.name) &&
            !g.icon &&
            g.proxies.length > 0,
        ),
      ).toBe(true);
      if (process.env.CHANNEL)
        expect(file.icon).toBe(
          "https://raw.githubusercontent.com/" +
            process.env.GITHUB_REPOSITORY +
            "/main/docs/stash/" +
            id +
            ".png",
        );
    }
    for (const k of ["rules", "rule-providers", "dns", "hosts", "mode"])
      expect(extended[k]).toEqual(base[k]);
    const all = extended["proxy-groups"];
    const labels = regions.map((r) => r.name);
    const start = all.findIndex((g: any) => g.name === labels[0]);
    expect(
      all.slice(start, start + regions.length).map((g: any) => g.name),
    ).toEqual(labels);
    expect(all[start - 1].name).toContain(" 策略 | ");
    expect(all[start + regions.length].name).toBe("🎯 节点 | 自定义 01");
    for (const g of all.slice(0, start)) {
      if (g.name.startsWith("📞")) expect(g.proxies).not.toContain(labels[0]);
      else expect(g.proxies.slice(1, 1 + regions.length)).toEqual(labels);
    }
  });
}
test("remote override list icons", () => {
  const manifest = JSON.parse(readFileSync("dist/manifest.json", "utf8"));
  for (const f of Object.keys(manifest.files).filter((f) =>
    f.endsWith(".stoverride"),
  )) {
    const icon = parse(readFileSync("dist/" + f, "utf8")).icon;
    if (!process.env.CHANNEL) {
      expect(icon).toBeUndefined();
      continue;
    }
    expect(icon).toMatch(
      /^https:\/\/raw\.githubusercontent\.com\/.+\/main\/docs\/stash\/[a-z-]+\.png$/,
    );
    expect(
      readFileSync(icon.split("/main/").at(-1)).subarray(1, 4).toString(),
    ).toBe("PNG");
  }
});
