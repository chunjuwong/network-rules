import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
const root = process.argv[2];
if (!root)
  throw Error("Provide a reviewed domain-list-community/data directory");
const catalog = parse(readFileSync("src/catalog.yaml", "utf8")) as Record<
  string,
  string
>;
const overlap = (a: string, b: string) =>
  a === b || a.endsWith("." + b) || b.endsWith("." + a);
// Never turn a full host, regexp or keyword into a suffix.
// Do not inherit broader ad-network lists or add providers' whole domains.
const protectedDomains = [
  ...Object.entries(catalog)
    .filter(([k]) => !["privacy", "domestic"].includes(k))
    .flatMap(([, v]) => v.split(/\s+/)),
  ..."adsense.com adwords.com admob.com doubleclick.net doubleclick.com googlesyndication.com googletagservices.com googleadservices.com google-analytics.com googlemarketingplatform.com googleapis.com onesignal.com adjust.com app-measurement.com appsflyer.com appsflyersdk.com sentry.io branch.io newrelic.com segment.com segment.io hotjar.com tencentads.com ad.weixin.qq.com ad.qq.com alibabagroup.com alimama.com tanx.com cnzz.com sensorsdata.cn growingio.com 3gppnetwork.org".split(
    " ",
  ),
];
const result = new Set<string>(),
  visited = new Set<string>();
function collect(file: string, tag: string) {
  if (!/^[a-z0-9._-]+$/.test(file) || visited.has(file + ":" + tag)) return;
  visited.add(file + ":" + tag);
  for (const line of readFileSync(join(root, file), "utf8").split(/\r?\n/)) {
    const [entry, ...tags] = line
      .split("#")[0]
      .trim()
      .toLowerCase()
      .split(/\s+/);
    if (!entry) continue;
    if (entry.startsWith("include:")) {
      if (tags.some((x) => !["@ads", "@telemetry"].includes(x))) continue;
      collect(entry.slice(8), tags[0] || tag);
      continue;
    }
    if (tag && !tags.includes(tag)) continue;
    const d = entry.replace(/^domain:/, "");
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d))
      continue;
    if (
      /google|facebook|doubleclick|adwords|admob|adsense|advertiser|snapads|amazon|paypal|pangle|twitter|bingads|microsoftads|msads|apple\.com|adobe|alimama|alipay|yandex|sber|tiktok|\.bank$|qhupdate|samsungads|advertising\.|csjplatform|\.cnzz\.|\.shopify/i.test(
        d,
      )
    )
      continue;
    if (protectedDomains.some((k) => overlap(d, k))) continue;
    if (
      /(^|[.-])(login|auth|id|oauth|pay|push|captcha|security|update|download|passport|account|verify|risk|payment|console|business)([.-]|$)/.test(
        d,
      )
    )
      continue;
    result.add(d);
  }
}
collect("category-ads", "");
collect("category-telemetry", "");
const domains = [...result]
  .sort()
  .filter(
    (d) =>
      !d
        .split(".")
        .some((_, i) => i > 0 && result.has(d.split(".").slice(i).join("."))),
  );
writeFileSync("src/data/filter.txt", domains.join("\n") + "\n");
console.log(domains.length, "review candidates");
