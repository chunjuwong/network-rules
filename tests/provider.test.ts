import { test, expect } from "vitest";
import { parse } from "yaml";
import { readFileSync } from "node:fs";
const read = (key: string) =>
  readFileSync(
    "dist/stash/" +
      key.replace(/^(standard|filtered)/, "$1-strategies") +
      ".stoverride",
    "utf8",
  );
for (const key of [
  "standard",
  "standard-regions",
  "filtered",
  "filtered-regions",
]) {
  test.skipIf(!process.env.CHANNEL)(key + " one-file provider", () => {
    const body = read(key + "-provider");
    const config = parse(body);
    const normal = parse(read(key));
    expect(config.icon).toEqual(normal.icon);
    expect(config["arguments-version"]).toBe(1);
    expect(config.arguments.subscription.required).toBe(true);
    expect(config["proxy-providers"]["nr-user-nodes"]).toEqual({
      url: "${args.subscription}",
      interval: 86400,
    });
    expect(body).not.toContain("include-all");
    expect(body).toContain("proxy-groups: #!replace");
    for (const k of ["rules", "dns", "rule-providers", "hosts"])
      expect(config[k]).toEqual(normal[k]);
    expect(config["proxy-groups"]).toEqual(
      normal["proxy-groups"].map((g: any) => {
        if (!g["include-all-proxies"]) return g;
        delete g["include-all-proxies"];
        delete g["include-all-providers"];
        return { ...g, use: ["nr-user-nodes"] };
      }),
    );
    if (key.includes("regions"))
      expect(config["proxy-groups"][0].proxies).toContain("🌐 地区 | 🇺🇸 美国");
  });
}
