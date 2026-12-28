import { readFileSync } from "node:fs";
type Entry = { category: string; via: string[]; domains: string[] };
export const platforms: Record<string, Entry> = JSON.parse(
  readFileSync("src/platforms.json", "utf8"),
);
export const featured: string[] = [
  "1Password",
  "Adobe",
  "Amazon",
  "Anthropic",
  "Apple",
  "AWS",
  "Bitwarden",
  "Canva",
  "Cloudflare",
  "Cursor",
  "DHL",
  "Discord",
  "Disney+",
  "Docker",
  "Dropbox",
  "eBay",
  "Figma",
  "GitHub",
  "GitLab",
  "Google",
  "Hugging Face",
  "LINE",
  "LinkedIn",
  "Meta",
  "Microsoft",
  "Netflix",
  "Notion",
  "One NZ",
  "OpenAI",
  "OpenRouter",
  "PayPal",
  "Perplexity",
  "Poe",
  "Proton",
  "Reddit",
  "Shopify",
  "Signal",
  "Slack",
  "Spotify",
  "Steam",
  "Stripe",
  "Telegram",
  "Tello",
  "TikTok",
  "Vercel",
  "Wikipedia",
  "Wise",
  "X",
  "xAI",
  "Zoom",
];
if (
  new Set(featured).size !== featured.length ||
  featured.some((n) => !Object.hasOwn(platforms, n))
)
  throw Error("Invalid featured platform");
export const overseas = "🌍 海外平台";
const unknown = "🐟 漏网之鱼";
const main = "🌐 主代理";
export const strategies = [
  ...new Set(featured.flatMap((n) => platforms[n].via)),
];
// Display order only. Keep classification priority and default selections intact.
const collator = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
  ignorePunctuation: true,
});
export const productNames = [...featured].sort(collator.compare);
export function platformPolicy(
  doc: Record<string, any>,
  domestic: string[],
  filter: string[],
) {
  const owners = new Map<string, string>();
  const groups = [overseas, unknown, ...productNames, ...strategies].map(
    (name) => ({
      name,
      type: "select",
      proxies: [main, ...(platforms[name]?.via ?? [])],
    }),
  );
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
      r === "RULE-SET,nr-global,🌐 主代理" ||
      (r.startsWith("DOMAIN-SUFFIX,") && r.endsWith(",🌐 主代理")),
  );
  if (first < 0 || rules.at(-1) !== "MATCH,🌐 主代理")
    throw Error("Unexpected managed fallback");
  // Keep more specific services such as aws.amazon.com ahead of parent domains.
  const productRules = [...owners]
    .sort(([a], [b]) => b.length - a.length)
    .map(
      ([d, p]) =>
        "DOMAIN-SUFFIX," + d + "," + (featured.includes(p) ? p : overseas),
    );
  const covered = new Set<string>();
  doc.rules = [
    ...rules.slice(0, first),
    ...productRules,
    ...rules
      .slice(first, -1)
      .filter(
        (r) => !r.startsWith("DOMAIN-SUFFIX,") || !owners.has(r.split(",")[1]),
      )
      .map((r) =>
        r.endsWith(",🌐 主代理") ? r.slice(0, -main.length) + overseas : r,
      ),
    "MATCH," + unknown,
  ].filter((rule: string) => {
    // Only a preceding unconditional suffix can make this suffix unreachable.
    // Preserve earlier child exceptions, and never assume a provider loaded.
    if (!rule.startsWith("DOMAIN-SUFFIX,")) return true;
    const domain = rule.split(",")[1];
    let d = domain;
    while (true) {
      if (covered.has(d)) return false;
      const at = d.indexOf(".");
      if (at < 0) break;
      d = d.slice(at + 1);
    }
    covered.add(domain);
    return true;
  });
  return groups;
}
