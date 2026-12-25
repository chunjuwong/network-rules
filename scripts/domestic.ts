import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
const source = process.argv[2];
if (!source)
  throw Error("Pass a reviewed domain-list-community/data directory");
const catalog = parse(readFileSync("src/catalog.yaml", "utf8")) as Record<
  string,
  string
>;
const known = Object.values(catalog).join(" ").split(/\s+/);
const skip = new Set(
  "category-cdn-cn category-httpdns-cn category-ads-all geolocation-!cn category-porn alicloud cloudflare github apple microsoft amazon google tiktok".split(
    " ",
  ),
);
const denied =
  "amazonaws.com cloudfront.net aliyuncs.com myqcloud.com akamaized.net windows.net azureedge.net azurewebsites.net fastly.net quic.cloud qiniucdn.com akamai.net edgekey.net azurefd.net cloudflare.net edgesuite.net 3gppnetwork.org alicdn.com sinaapp.com vercel.app netlify.app workers.dev pages.dev r2.dev onrender.com appspot.com googleapis.cn google.cn microsoft.cn apple.cn icloud.com.cn microsoft.com.cn amazon.cn apple.com.cn".split(
    " ",
  );
const found = new Set<string>(),
  visited = new Set<string>();
function visit(key: string) {
  if (visited.has(key) || skip.has(key) || !/^[-a-z0-9_.]+$/.test(key)) return;
  visited.add(key);
  for (const line of readFileSync(join(source, key), "utf8").split(/\r?\n/)) {
    const [item, ...attrs] = line
      .split("#")[0]
      .trim()
      .toLowerCase()
      .split(/\s+/);
    if (!item || attrs.includes("@!cn")) continue;
    if (item.startsWith("include:")) {
      if (attrs.every((a) => a === "@-!cn")) visit(item.slice(8));
      continue;
    }
    const d = item.replace(/^domain:/, "");
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d))
      continue;
    if (
      ["com.cn", "org.cn", "net.cn", "ac.cn", "co.uk", "wechat.com"].includes(d)
    )
      continue;
    if (
      [...known, ...denied].some(
        (k) => d === k || d.endsWith("." + k) || k.endsWith("." + d),
      )
    )
      continue;
    found.add(d);
  }
}
visit("geolocation-cn");
const result = [...found]
  .filter(
    (d) =>
      !d
        .split(".")
        .some((_, i) => i > 0 && found.has(d.split(".").slice(i).join("."))),
  )
  .sort();
console.log(result.length, "suffixes", visited.size, "groups");
writeFileSync("src/data/domestic.txt", result.join("\n") + "\n");
