import { parse, stringify } from "yaml";

// Tokens are hints in node names, never assertions about IP geolocation.
const hints = [
  "HK 香港 香港|Hong[ -]?Kong|HKG",
  "MO 澳门 澳门|澳門|Macau|Macao|MFM",
  "TW 台湾 台湾|台灣|臺灣|台北|臺北|Taiwan|Taipei|TPE",
  "JP 日本 日本|东京|東京|大阪|Japan|Tokyo|Osaka|JPN|NRT|KIX",
  "SG 新加坡 新加坡|狮城|獅城|Singapore|SGP|SIN",
  "KR 韩国 韩国|韓國|首尔|首爾|South[ -]?Korea|Seoul|KOR|ICN",
  "US 美国 美国|美國|洛杉矶|洛杉磯|纽约|紐約|西雅图|硅谷|United[ -]?States|USA|Los[ -]?Angeles|Seattle|LAX|SFO|NYC",
  "CA 加拿大 加拿大|温哥华|多伦多|Canada|Vancouver|Toronto|YVR",
  "GB 英国 英国|英國|伦敦|倫敦|United[ -]?Kingdom|London|UK|GBR|LHR",
  "DE 德国 德国|德國|法兰克福|Germany|Frankfurt|DEU",
  "FR 法国 法国|法國|巴黎|France|Paris",
  "NL 荷兰 荷兰|荷蘭|阿姆斯特丹|Netherlands|Amsterdam|AMS",
  "AU 澳大利亚 澳大利亚|澳大利亞|澳洲|悉尼|雪梨|Australia|Sydney|SYD",
  "NZ 新西兰 新西兰|紐西蘭|新西蘭|奥克兰|New[ -]?Zealand|Auckland|AKL",
  "IN 印度 印度|India|Mumbai",
  "TH 泰国 泰国|泰國|曼谷|Thailand|Bangkok|BKK",
  "MY 马来西亚 马来西亚|馬來西亞|吉隆坡|Malaysia|KUL",
  "VN 越南 越南|Vietnam|Hanoi",
  "PH 菲律宾 菲律宾|菲律賓|Philippines|Manila",
  "ID 印度尼西亚 印度尼西亚|印度尼西亞|印尼|Indonesia|Jakarta",
  "KH 柬埔寨 柬埔寨|Cambodia",
  "LA 老挝 老挝|老撾|寮國|Laos",
  "MM 缅甸 缅甸|緬甸|Myanmar",
  "BD 孟加拉国 孟加拉|Bangladesh",
  "PK 巴基斯坦 巴基斯坦|Pakistan",
  "AE 阿联酋 阿联酋|阿聯酋|迪拜|Dubai|UAE",
  "TR 土耳其 土耳其|Turkey|Türkiye|Istanbul",
  "IL 以色列 以色列|Israel",
  "SA 沙特阿拉伯 沙特|Saudi[ -]?Arabia",
  "IT 意大利 意大利|義大利|Italy|Milan",
  "ES 西班牙 西班牙|Spain|Madrid",
  "PT 葡萄牙 葡萄牙|Portugal|Lisbon",
  "CH 瑞士 瑞士|Switzerland|Zurich",
  "AT 奥地利 奥地利|奧地利|Austria|Vienna",
  "BE 比利时 比利时|比利時|Belgium",
  "IE 爱尔兰 爱尔兰|愛爾蘭|Ireland|Dublin",
  "FI 芬兰 芬兰|芬蘭|Finland|Helsinki",
  "SE 瑞典 瑞典|Sweden|Stockholm",
  "NO 挪威 挪威|Norway|Oslo",
  "DK 丹麦 丹麦|丹麥|Denmark|Copenhagen",
  "PL 波兰 波兰|波蘭|Poland|Warsaw",
  "CZ 捷克 捷克|Czechia|Prague",
  "RU 俄罗斯 俄罗斯|俄羅斯|俄国|Russia|Moscow",
  "UA 乌克兰 乌克兰|烏克蘭|Ukraine",
  "BR 巴西 巴西|Brazil|Brasil",
  "AR 阿根廷 阿根廷|Argentina",
  "MX 墨西哥 墨西哥|Mexico",
  "CL 智利 智利|Chile",
  "ZA 南非 南非|South[ -]?Africa",
  "EG 埃及 埃及|Egypt",
];
export const regions = hints.map((row) => {
  const [code, title, ...words] = row.split(" ");
  const flag = Array.from(code, (c) =>
    String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65),
  ).join("");
  const labels = words.join(" ").split("|");
  const chinese = labels.filter((x) => /^[\u4e00-\u9fff]/.test(x));
  const latin = labels.filter((x) => !chinese.includes(x));
  // LA often means Los Angeles; the two-letter token alone is ambiguous.
  if (!["LA", "NO", "IN", "AT", "ID", "IT", "BE"].includes(code))
    latin.push(code);
  return {
    name: "🌐 地区｜" + flag + " " + title,
    pattern:
      flag +
      "|" +
      chinese.join("|") +
      "|(?:^|[^A-Za-z])(?:" +
      latin.join("|") +
      ")(?:$|[^A-Za-z])",
  };
});
type Region = (typeof regions)[number];
function attachRegions(config: Record<string, any>, regions: Region[]) {
  const original = config["proxy-groups"];
  const groups = original.map((g: any) => ({ ...g }));
  const directNames = (config.proxies ?? [])
    .filter(
      (p: any) =>
        !["direct", "reject", "reject-drop", "pass"].includes(
          String(p.type).toLowerCase(),
        ),
    )
    .map((p: { name: string }) => p.name);
  const matchers = regions.map((r) => new RegExp(r.pattern, "i"));
  const buckets: string[][] = Array.from(
    { length: regions.length + 1 },
    () => [],
  );
  for (const n of directNames) {
    const clean = n.replace(/印度尼西[亚亞]/g, "印尼");
    const matches: number[] = [];
    matchers.forEach((re, i) => {
      if (re.test(clean)) matches.push(i);
    });
    buckets[matches.length === 1 ? matches[0] : regions.length].push(n);
  }
  const out = buckets.flatMap((proxies, i) => {
    if (!proxies.length) return [];
    let name = regions[i]?.name ?? "❓ 未识别节点";
    while (
      directNames.includes(name) ||
      original.some((g: any) => g.name === name)
    )
      name += " · 分组";
    return [{ name, type: "select", proxies }];
  });
  const labels = out.map((x) => x.name);
  // Preserve the original default and all explicit node choices.
  const nodes = new Set(directNames);
  for (const g of groups) {
    const choices = g.proxies ?? [];
    const index = choices.findIndex((p: string) => nodes.has(p));
    const pos =
      g === groups[0]
        ? Math.min(1, choices.length)
        : index < 0
          ? choices.length
          : index;
    if (labels.length)
      g.proxies = [...choices.slice(0, pos), ...labels, ...choices.slice(pos)];
  }
  groups.push(...out);
  return { ...config, "proxy-groups": groups };
}

export function composeRegions(script: string) {
  const marker = "function main(config) {";
  if (!script.includes(marker)) throw Error("No managed function");
  return (
    script.replace(marker, "function basePolicy(config) {") +
    "\nfunction main(config) {return (" +
    attachRegions.toString() +
    ")(basePolicy(config)," +
    JSON.stringify(regions) +
    ");}\n"
  );
}

export const stashMembers = {
  "include-all-proxies": true,
  "include-all-providers": true,
};
// Keep the old groups-only URL for existing installations.
// Stash treats empty groups as DIRECT. Keep a non-direct first member.
export function addStashRegions(groups: Record<string, any>[]) {
  const labels = regions.map((r) => r.name);
  for (const g of groups) {
    g.proxies = [...g.proxies, ...labels];
  }
  for (const r of regions)
    groups.push({
      name: r.name,
      type: "select",
      proxies: ["REJECT"],
      ...stashMembers,
      filter: "(?i)(" + r.pattern + ")",
      ...(r.name.endsWith(" 印度")
        ? { "exclude-filter": "印度尼西[亚亞]" }
        : {}),
    });
  return groups;
}
export function stashRegions(script: string) {
  const groups = addStashRegions(parse(script)["proxy-groups"]);
  return stringify(
    {
      name: "Network Rules · 地区分组（旧版）",
      desc: "请停用本项，改为只启用带地区分组的业务版或过滤版。",
      "proxy-groups": groups,
    },
    { lineWidth: 0 },
  ).replace("proxy-groups:\n", "proxy-groups: #!replace\n");
}
