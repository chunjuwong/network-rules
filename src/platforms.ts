import { readFileSync } from "node:fs";
type Entry = { category: string; via: string[]; domains: string[] };
export const platforms: Record<string, Entry> = JSON.parse(
  readFileSync("src/platforms.json", "utf8"),
);
const overseas = "🌍 其他海外服务";
const unknown = "🐟 漏网之鱼";
const main = "NR-Main";
export const strategies = [
  ...new Set(Object.values(platforms).flatMap((x) => x.via)),
];
export function platformPolicy(
  doc: Record<string, any>,
  domestic: string[],
  filter: string[],
) {
  const owners = new Map<string, string>();
  const groups = [
    overseas,
    unknown,
    ...strategies,
    ...Object.keys(platforms),
  ].map((name) => ({
    name,
    type: "select",
    proxies: [main, ...(platforms[name]?.via ?? [])],
  }));
  if (new Set([main, ...groups.map((g) => g.name)]).size !== groups.length + 1)
    throw Error("Duplicate selector");
  for (const [product, { domains, via }] of Object.entries(platforms)) {
    if (!domains.length || !via.length || /[,\r\n]/.test(product))
      throw Error(product);
    for (const d of domains) {
      if (
        !/^(?:[a-z0-9-]+\.)+[a-z]{2,}$/.test(d) ||
        owners.has(d) ||
        domestic.some((k) => d === k || d.endsWith("." + k)) ||
        filter.some((k) => d === k || d.endsWith("." + k))
      )
        throw Error("Conflicting product domain " + d);
      owners.set(d, product);
    }
  }
  const rules: string[] = doc.rules;
  const first = rules.findIndex(
    (r) =>
      r === "RULE-SET,nr-global,NR-Main" ||
      (r.startsWith("DOMAIN-SUFFIX,") && r.endsWith(",NR-Main")),
  );
  if (first < 0 || rules.at(-1) !== "MATCH,NR-Main")
    throw Error("Unexpected managed fallback");
  // Keep more specific services such as aws.amazon.com ahead of parent domains.
  const productRules = [...owners]
    .sort(([a], [b]) => b.length - a.length)
    .map(([d, p]) => "DOMAIN-SUFFIX," + d + "," + p);
  doc.rules = [
    ...rules.slice(0, first),
    ...productRules,
    ...rules
      .slice(first, -1)
      .map((r) =>
        r.endsWith(",NR-Main") ? r.slice(0, -main.length) + overseas : r,
      ),
    "MATCH," + unknown,
  ];
  return groups;
}
