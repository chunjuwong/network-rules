import { addStashRegions, stashMembers } from "./regions.ts";
import { badge, tabLabel } from "./badges.ts";
import { platformPolicy, platforms, strategies } from "./platforms.ts";
import { Document, isSeq, parse } from "yaml";
import { generate, type Catalog, type Options } from "./engine.ts";

// The remote script is a pure transformation. No URL fetches, logging or eval.
function nodesOnly(c: Record<string, any>, policy: Record<string, any>) {
  const proxies = c.proxies ?? [];
  const sources = c["proxy-providers"] ?? {};
  if (
    !Array.isArray(proxies) ||
    !sources ||
    typeof sources !== "object" ||
    Array.isArray(sources)
  )
    throw Error("Network Rules: invalid node input");
  const kept = proxies.filter(
    (n) =>
      !["direct", "reject", "pass", "reject-drop"].includes(
        String(n?.type).toLowerCase(),
      ),
  );
  const names = kept.map((n) => n?.name);
  const providers = Object.keys(sources);
  if (!names.length && !providers.length)
    throw Error("Network Rules: no nodes or providers");
  if (
    names.some(
      (n) =>
        typeof n !== "string" ||
        !n.trim() ||
        /^(🌐 主代理|DIRECT|REJECT|REJECT-DROP|PASS|GLOBAL)$/i.test(n),
    ) ||
    new Set(names).size !== names.length
  )
    throw Error("Network Rules: reserved or duplicate node name");
  const selectors = policy["proxy-groups"];
  const reserved = new Set(selectors.map((g: any) => g.name));
  if (names.some((n) => reserved.has(n)))
    throw Error("Network Rules: node conflicts with selector");
  const main: Record<string, unknown> = { name: "🌐 主代理", type: "select" };
  if (names.length) main.proxies = names;
  if (providers.length) main.use = providers;
  const result: Record<string, unknown> = {
    ...policy,
    "proxy-groups": [
      main,
      ...selectors.map((g: any) => ({
        ...g,
        proxies: [...g.proxies, ...names],
        ...(providers.length ? { use: providers } : {}),
      })),
    ],
  };
  if (names.length) result.proxies = kept;
  if (providers.length) result["proxy-providers"] = sources;
  return result;
}

export function managed(
  data: Catalog,
  options: Options,
  filter: string[],
  enabled: boolean,
  { regional = false, explicitProvider = false, compact = false } = {},
) {
  const stash = options.client === "stash";
  const doc = parse(
    generate(data, {
      ...options,
      mode: "profile",
      privacy: false,
      dns: true,
      geo: true,
      advanced: false,
      wifi: false,
      auto: false,
      notice: undefined,
    }).body,
  );
  delete doc["proxy-providers"];
  delete doc["proxy-groups"];
  if (enabled) {
    const before =
      doc.rules.indexOf("IP-CIDR,1.0.0.1/32,🌐 主代理,no-resolve") + 1;
    if (!before) throw Error("Missing DNS routes");
    if (options.remote) {
      doc["rule-providers"]["nr-filter"] = {
        type: "http",
        behavior: "domain",
        url: options.remote + "/rules/filter.yaml",
        interval: 86400,
        ...(stash ? {} : { path: "./rules/nr-filter.yaml" }),
      };
      doc.rules.splice(before, 0, "RULE-SET,nr-filter,REJECT");
    } else
      doc.rules.splice(
        before,
        0,
        ...filter.map((d) => "DOMAIN-SUFFIX," + d + ",REJECT"),
      );
  }
  doc["proxy-groups"] = platformPolicy(doc, data.domestic, filter);
  {
    const names = new Map<string, string>();
    if (compact) {
      doc["proxy-groups"] = doc["proxy-groups"].filter(
        (g: any) =>
          !strategies.includes(g.name) && !Object.hasOwn(platforms, g.name),
      );
      for (const name of Object.keys(platforms)) names.set(name, "🌐 主代理");
    }
    for (const g of doc["proxy-groups"]) {
      const key = g.name;
      if (strategies.includes(key)) g.name = key.replace(" ", " 策略 | ");
      else if (Object.hasOwn(platforms, key)) {
        if (!stash) g.icon = badge(key);
        g.name = tabLabel(key, platforms[key].category);
      } else continue;
      names.set(key, g.name);
    }
    for (const g of doc["proxy-groups"])
      g.proxies = g.proxies.map((n: string) => names.get(n) ?? n);
    doc.rules = doc.rules.map((rule: string) => {
      const parts = rule.split(",");
      const target = names.get(parts[2]);
      if (target) parts[2] = target;
      return parts.join(",");
    });
  }
  const header = options.remote
    ? ""
    : (options.notice || "")
        .split("\n")
        .map((x) => (stash ? "# " : "// ") + x)
        .join("\n") + "\n";
  if (!stash)
    return (
      header +
      "// Telegram and Deno marks belong to their owners. Independent project. https://github.com/chunjuwong/network-rules/blob/main/docs/icons.md\nfunction main(config) {\n  return (" +
      nodesOnly.toString() +
      ")(config," +
      JSON.stringify(doc) +
      ");\n}\n"
    );
  const groups = [
    { name: "🌐 主代理", type: "select", proxies: ["REJECT"], ...stashMembers },
    ...doc["proxy-groups"].map((g: any) => ({ ...g, ...stashMembers })),
  ];
  if (regional) addStashRegions(groups);
  if (explicitProvider)
    for (const group of groups) {
      delete group["include-all-proxies"];
      delete group["include-all-providers"];
      group.use = ["nr-user-nodes"];
    }
  const output = new Document({
    name:
      "Network Rules · " +
      (enabled ? "过滤版" : "业务版") +
      (compact
        ? regional
          ? "带地区"
          : "（精简）"
        : regional
          ? "带平台和地区"
          : "带平台") +
      (explicitProvider ? "（指定代理集）" : ""),
    desc: explicitProvider
      ? "在本机填写 HTTPS Clash YAML 地址，更新代理集并手选节点。仅启用这一份。"
      : "使用订阅节点，替换策略组、规则、DNS 和 hosts。请在 🌐 主代理 手选节点。REJECT 会拒绝连接。",
    ...doc,
    ...(explicitProvider
      ? {
          "arguments-version": 1,
          arguments: {
            subscription: {
              type: "input",
              title: "HTTPS Clash YAML 订阅地址",
              required: true,
              "max-length": 4096,
            },
          },
          "proxy-providers": {
            "nr-user-nodes": { url: "${args.subscription}", interval: 86400 },
          },
        }
      : {}),
    "proxy-groups": groups,
    "rule-providers": doc["rule-providers"] || {},
    hosts: {},
  });
  // A region list is repeated across hundreds of groups. Keep it on one line.
  if (regional)
    for (let i = 0; i < groups.length; i++) {
      const members = output.getIn(["proxy-groups", i, "proxies"], true);
      if (isSeq(members)) members.flow = true;
    }
  const content = output.toString({
    lineWidth: 0,
    flowCollectionPadding: false,
    indentSeq: !regional || !!options.remote,
  });
  return (
    header +
    content.replace(
      /^(proxy-groups|dns|hosts|rules|rule-providers):( \{\})?$/gm,
      "$1:$2 #!replace",
    )
  );
}
