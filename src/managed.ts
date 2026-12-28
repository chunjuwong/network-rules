import {
  addStashRegions,
  stashMembers,
  attachRegions,
  regions,
} from "./regions.ts";
import { actionBadge, badge, tabLabel } from "./badges.ts";
import { platformPolicy, platforms, strategies } from "./platforms.ts";
import { Document, isSeq, parse } from "yaml";
import {
  callingGateways,
  generate,
  type Catalog,
  type Options,
} from "./engine.ts";

// The remote script is a pure transformation. No URL fetches, logging or eval.
function nodesOnly(c: Record<string, any>, policy: Record<string, any>) {
  // A failed transform may leave a vendor profile active. Return the guarded
  // policy without subscription members on missing or conflicting input.
  const proxies = c?.proxies ?? [];
  const sources = c?.["proxy-providers"] ?? {};
  if (
    !Array.isArray(proxies) ||
    !sources ||
    typeof sources !== "object" ||
    Array.isArray(sources)
  )
    return policy;
  const kept = proxies.filter(
    (n) =>
      !["direct", "reject", "pass", "reject-drop"].includes(
        String(n?.type).trim().toLowerCase(),
      ),
  );
  const names = kept.map((n) => n?.name);
  const providers = Object.keys(sources);
  if (!names.length && !providers.length) return policy;
  if (
    names.some(
      (n) =>
        typeof n !== "string" ||
        !n.trim() ||
        n !== n.trim() ||
        /[\r\n]/.test(n) ||
        /^(🌐 主代理|DIRECT|REJECT(?:-DROP|-NO-DROP|-TINYGIF|-IMG|-DICT|-ARRAY|-200|-VIDEO)?|PASS|PASS-RULE|COMPATIBLE|GLOBAL)$/i.test(
          n,
        ),
    ) ||
    new Set(names).size !== names.length
  )
    return policy;
  const selectors = policy["proxy-groups"];
  const reserved = new Set(selectors.map((g: any) => g.name));
  if (names.some((n) => reserved.has(n))) return policy;
  // Vendor groups have been removed. Keep intact chains between explicit
  // nodes, but never silently strip a hop or depend on a generated selector.
  const links = new Map(kept.map((n) => [n.name, n["dialer-proxy"]]));
  const checked = new Set<string>();
  function validChain(start: string) {
    const seen = new Set<string>();
    let next = start;
    while (next && next !== "DIRECT" && next !== "REJECT") {
      if (checked.has(next)) break;
      if (!links.has(next) || seen.has(next)) return false;
      seen.add(next);
      next = links.get(next);
    }
    for (const name of seen) checked.add(name);
    return true;
  }
  if (names.some((n) => !validChain(n))) return policy;
  for (const name of providers) {
    const p = sources[name];
    if (
      !name.trim() ||
      name === "default" ||
      !p ||
      typeof p !== "object" ||
      Array.isArray(p) ||
      !validChain(p.proxy) ||
      !validChain(p.override?.["dialer-proxy"])
    )
      return policy;
  }
  const result: Record<string, unknown> = {
    ...policy,
    "proxy-groups": selectors.map((g: any) => {
      if (!g.name.startsWith("🎯 节点 | 自定义 ")) return g;
      return {
        ...g,
        proxies: [...g.proxies, ...names],
        ...(providers.length ? { use: providers.slice() } : {}),
      };
    }),
  };
  if (names.length) result.proxies = kept;
  if (providers.length) result["proxy-providers"] = sources;
  return result;
}

export function presetLabel(shared: boolean, regional: boolean) {
  if (shared) return regional ? "带策略和地区" : "带策略";
  return regional ? "带地区" : "";
}

// Derive resolver selection from the final, renamed routing table. Neither
// shared strategies nor individual subscription members own domain rules.
function businessDns(doc: Record<string, any>, stash: boolean) {
  const dns = doc.dns;
  const policy: Record<string, string[]> = dns["nameserver-policy"];
  const upstreams: string[] = dns.nameserver;
  const unknown = "🐟 漏网之鱼";
  const byGroup = (group: string) => {
    // Stash documents follow-rule, but not Concord's named upstream syntax.
    // Reserve one IP for residual queries, keeping classified local queries
    // independent of an explicit DIRECT/REJECT choice on the catch-all.
    if (stash) return [upstreams[group === unknown ? 1 : 0]];
    if (/[&=]/.test(group)) throw Error("Unsafe DNS selector " + group);
    return upstreams.map((url) => url + "#" + encodeURIComponent(group));
  };
  const routes: Record<string, string[]> = {};
  for (const rule of doc.rules) {
    const [kind, domain, group] = rule.split(",");
    if (kind !== "DOMAIN-SUFFIX" && kind !== "RULE-SET") continue;
    const key = kind === "RULE-SET" ? "rule-set:" + domain : "+." + domain;
    if (group === "REJECT" && !stash) routes[key] = ["rcode://refused"];
    if (group === "🌍 海外平台" || group.includes(" 平台 | "))
      routes[key] ??= byGroup(group);
  }
  // LAN, carrier bootstrap and exact mainland exceptions precede sets.
  // Concord tests successive blocks of domain patterns and rule sets in order.
  const domestic = policy["rule-set:nr-direct"];
  delete policy["rule-set:nr-direct"];
  dns["nameserver-policy"] = {
    ...policy,
    ...routes,
    ...(domestic ? { "rule-set:nr-direct": domestic } : {}),
  };
  dns.nameserver = byGroup(unknown);
  const shared = "IP-CIDR,1.1.1.1/32,🌐 主节点,no-resolve";
  const fallback = "IP-CIDR,1.0.0.1/32,🌐 主节点,no-resolve";
  doc.rules = stash
    ? doc.rules.map((r: string) =>
        r === fallback ? "IP-CIDR,1.0.0.1/32," + unknown + ",no-resolve" : r,
      )
    : doc.rules.filter((r: string) => r !== shared && r !== fallback);
}

export function managed(
  data: Catalog,
  options: Options,
  filter: string[],
  enabled: boolean,
  { regional = false, explicitProvider = false, shared = false } = {},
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
    const names = new Map<string, string>([["🌐 主代理", "🌐 主节点"]]);
    if (!shared) {
      doc["proxy-groups"] = doc["proxy-groups"].filter(
        (g: any) => !strategies.includes(g.name),
      );
      for (const g of doc["proxy-groups"])
        g.proxies = g.proxies.filter((n: string) => !strategies.includes(n));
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
  // Only leaf selectors import nodes. Repeated node lists make large
  // subscriptions expensive and would also let providers leak into call groups.
  const slots = Array.from(
    { length: regional ? 5 : 10 },
    (_, i) => "🎯 节点 | 自定义 " + String(i + 1).padStart(2, "0"),
  );
  if (doc.rules.at(-1) !== "MATCH,🐟 漏网之鱼")
    throw Error("Expected the final unknown-traffic selector");
  // STUN/TURN follow their destination owner, including the final MATCH.
  const calls = callingGateways();
  const hosts = calls.flatMap((c) => c.hosts);
  // Scope mainland exceptions to documented services, including the one
  // nested below the global office.com policy. Never infer routing from .cn.
  const mainland = [
    "www.apple.com.cn",
    "login.partner.microsoftonline.cn",
    "login.chinacloudapi.cn",
    "mooncake.ecs.office.com",
  ];
  const firstProduct = doc.rules.findIndex((rule: string) =>
    rule.includes(" 平台 | "),
  );
  if (firstProduct < 0) throw Error("No platform boundary");
  doc.rules.splice(
    firstProduct,
    0,
    ...mainland.map((h) => "DOMAIN," + h + ",DIRECT"),
  );
  const at = doc.rules.indexOf("IP-CIDR,1.0.0.1/32,🌐 主节点,no-resolve");
  if (at < 0) throw Error("Missing bootstrap rules");
  doc.rules.splice(
    at + 1,
    0,
    ...calls.flatMap((c) => c.hosts.map((h) => "DOMAIN," + h + "," + c.name)),
  );
  doc.dns["fake-ip-filter"] = hosts;
  doc.dns["nameserver-policy"] = {
    ...Object.fromEntries(
      ["+.local", "+.localhost", "+.home.arpa"].map((h) => [h, ["system"]]),
    ),
    ...Object.fromEntries(
      [...hosts, ...mainland].map((h) => [
        h,
        [...doc.dns["proxy-server-nameserver"]],
      ]),
    ),
    ...doc.dns["nameserver-policy"],
  };
  businessDns(doc, stash);
  const [overseas, unknown, ...rest] = doc["proxy-groups"];
  const groups: Record<string, any>[] = [
    { name: "🌐 主节点", type: "select", proxies: ["⛔ REJECT", ...slots] },
    ...[overseas, unknown].map((g) => ({
      ...g,
      proxies: [...g.proxies, ...slots, "🟢 DIRECT", "⛔ REJECT"],
    })),
    ...calls.map((c) => ({
      name: c.name,
      type: "select",
      proxies: ["⛔ REJECT", "🟢 DIRECT", ...slots],
    })),
    ...rest.map((g: Record<string, any>) => ({
      ...g,
      proxies: [...g.proxies, ...slots, "🟢 DIRECT", "⛔ REJECT"],
    })),
    ...slots.map((name) => ({
      name,
      type: "select",
      proxies: ["⛔ REJECT"],
      ...(stash ? stashMembers : {}),
    })),
    {
      name: "🟢 DIRECT",
      type: "select",
      proxies: ["DIRECT"],
      // A local connectivity check for this selector only. Keep the user's
      // global proxy test endpoint and subscription health checks untouched.
      ...(stash
        ? {}
        : {
            icon: actionBadge("DIRECT"),
            url: "https://connect.rom.miui.com/generate_204",
          }),
    },
    {
      name: "⛔ REJECT",
      type: "select",
      proxies: ["REJECT"],
      ...(stash ? {} : { icon: actionBadge("REJECT") }),
    },
  ];
  doc["proxy-groups"] = groups;
  const header = options.remote
    ? ""
    : (options.notice || "")
        .split("\n")
        .map((x) => (stash ? "# " : "// ") + x)
        .join("\n") + "\n";
  if (!stash) {
    const body =
      "(" + nodesOnly.toString() + ")(config," + JSON.stringify(doc) + ")";
    const result = regional
      ? "(" +
        attachRegions.toString() +
        ")(" +
        body +
        "," +
        JSON.stringify(regions) +
        ")"
      : body;
    return (
      header +
      "// Telegram and Deno marks belong to their owners. Independent project. https://github.com/chunjuwong/network-rules/blob/main/docs/icons.md\nfunction main(config) {\n  return " +
      result +
      ";\n}\n"
    );
  }
  if (regional) addStashRegions(groups);
  if (explicitProvider)
    for (const group of groups) {
      if (!group["include-all-proxies"]) continue;
      delete group["include-all-proxies"];
      delete group["include-all-providers"];
      group.use = ["nr-user-nodes"];
    }
  const output = new Document({
    name:
      "Network Rules · " +
      (enabled ? "过滤版" : "标准版") +
      presetLabel(shared, regional) +
      (explicitProvider ? "（指定代理集）" : ""),
    desc: explicitProvider
      ? "在本机填写 HTTPS Clash YAML 地址，主节点与通话默认拒绝，先选节点再设置主节点。"
      : "国内及局域网直连。主节点与通话默认拒绝，先在地区或自定义组选节点，再设置主节点。检查历史选择。",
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
