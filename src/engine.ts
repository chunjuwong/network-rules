export type Catalog = Record<string, string[]>;
export type Options = {
  client: "stash" | "flclash";
  mode: "overlay" | "profile";
  group: string;
  url: string;
  dns: boolean;
  privacy: boolean;
  advanced: boolean;
  remote: string;
  wifi: boolean;
  geo: boolean;
};
export function generate(data: Catalog, o: Options) {
  const stash = o.client === "stash",
    full = o.mode === "profile";
  const group = full ? "NR-Main" : o.group.trim();
  if (
    !group ||
    /[,#\r\n$]/.test(group) ||
    /^(direct|global|reject|reject-drop|pass)$/i.test(group)
  )
    throw Error("请输入现有代理策略组全名，不能使用保留名称、逗号、# 或 $");
  if (full) {
    let u: URL;
    try {
      u = new URL(o.url);
    } catch {
      throw Error("请填写 HTTPS 节点订阅地址");
    }
    if (
      u.protocol !== "https:" ||
      u.username ||
      u.password ||
      u.hash ||
      /[\s$]/.test(o.url)
    )
      throw Error("订阅需为 HTTPS 地址，不含空白、片段、$ 或内嵌用户信息");
  }
  const advanced = full && o.advanced;
  const categories = ["ai", "media", "download"];
  const target = stash && !full ? "$" + "{args.exit}" : group;
  const rules = [
    "DOMAIN-SUFFIX,local,DIRECT",
    "DOMAIN-SUFFIX,localhost,DIRECT",
    "DOMAIN-SUFFIX,home.arpa,DIRECT",
    ...[
      "10.0.0.0/8",
      "127.0.0.0/8",
      "172.16.0.0/12",
      "192.168.0.0/16",
      "169.254.0.0/16",
      "224.0.0.0/4",
      "::1/128",
      "fc00::/7",
      "fe80::/10",
      "ff00::/8",
    ].map(
      (ip) =>
        (ip.includes(":") ? "IP-CIDR6" : "IP-CIDR") +
        "," +
        ip +
        ",DIRECT,no-resolve",
    ),
  ];
  const providers: Record<string, unknown> = {};
  function add(name: string, domains: string[], dest: string) {
    if (o.remote) {
      const id = "nr-" + name;
      providers[id] = {
        type: "http",
        behavior: "domain",
        url: o.remote + "/rules/" + name + ".yaml",
        interval: 86400,
        ...(stash ? {} : { path: "./rules/" + id + ".yaml" }),
      };
      rules.push("RULE-SET," + id + "," + dest);
    } else
      for (const d of domains) rules.push("DOMAIN-SUFFIX," + d + "," + dest);
  }
  if (o.privacy) add("privacy", data.privacy, "REJECT");
  if (advanced) for (const k of categories) add(k, data[k], "NR-" + k);
  const overseas = Object.keys(data).filter(
    (k) => !["privacy", "domestic"].includes(k),
  );
  add(
    "global",
    overseas
      .filter((k) => !advanced || !categories.includes(k))
      .flatMap((k) => data[k]),
    target,
  );
  add("direct", data.domestic, "DIRECT");
  if (o.geo) rules.push("GEOIP,CN,DIRECT,no-resolve");
  if (full) rules.push("MATCH," + target);
  const extra: Record<string, unknown> = {};
  if (Object.keys(providers).length) extra["rule-providers"] = providers;
  const dns: Record<string, unknown> = {};
  if (o.dns)
    Object.assign(dns, {
      ...(stash
        ? {}
        : {
            enable: true,
            "enhanced-mode": "fake-ip",
            "default-nameserver": ["223.5.5.5", "119.29.29.29"],
          }),
      nameserver: ["https://1.1.1.1/dns-query", "https://1.0.0.1/dns-query"],
      "proxy-server-nameserver": ["223.5.5.5", "119.29.29.29"],
      "nameserver-policy": { "+.cn": ["223.5.5.5", "119.29.29.29"] },
    });
  if (o.wifi)
    dns["fake-ip-filter"] = ["+.3gppnetwork.org", "+.pub.3gppnetwork.org"];
  if (Object.keys(dns).length) extra.dns = dns;
  function apply(
    c: Record<string, any>,
    g: string,
    r: string[],
    e: Record<string, any>,
  ) {
    const groups = c["proxy-groups"];
    if (
      !Array.isArray(groups) ||
      groups.filter((x) => x.name === g).length !== 1
    )
      throw Error("Network Rules: missing or duplicate target group");
    const seen: string[] = [],
      done: string[] = [];
    function visit(n: string) {
      if (seen.includes(n)) throw Error("Network Rules: group cycle");
      if (done.includes(n)) return;
      const x = groups.find((y: { name: string }) => y.name === n);
      if (!x) return;
      if (
        !x.proxies?.length &&
        !x.use?.length &&
        !x["include-all"] &&
        !x["include-all-proxies"] &&
        !x["include-all-providers"]
      )
        throw Error("Network Rules: empty group");
      seen.push(n);
      for (const p of x.proxies || []) visit(p);
      seen.pop();
      done.push(n);
    }
    visit(g);
    if (
      !Array.isArray(c.rules) ||
      !c.rules.some((s: string) => /^(MATCH|FINAL),/i.test(s))
    )
      throw Error("Network Rules: missing fallback");
    const rp = { ...c["rule-providers"] };
    for (const k of Object.keys(e["rule-providers"] || {})) {
      const entry = e["rule-providers"][k];
      if (rp[k] && JSON.stringify(rp[k]) !== JSON.stringify(entry))
        throw Error("Network Rules: provider conflict");
      rp[k] = entry;
    }
    const added = new Set(r);
    const old = c.rules.filter((s: string) => !added.has(s));
    let i = 0;
    while (i < old.length && /,REJECT(-DROP)?(,|$)/i.test(old[i])) i++;
    const out: Record<string, any> = {
      ...c,
      rules: [...old.slice(0, i), ...r, ...old.slice(i)],
    };
    if (e["rule-providers"]) out["rule-providers"] = rp;
    if (e.dns) {
      const d = { ...c.dns, ...e.dns };
      if (e.dns["nameserver-policy"])
        d["nameserver-policy"] = {
          ...c.dns?.["nameserver-policy"],
          ...e.dns["nameserver-policy"],
        };
      if (e.dns["fake-ip-filter"]) {
        if (
          c.dns?.["fake-ip-filter-mode"] &&
          c.dns["fake-ip-filter-mode"] !== "blacklist"
        )
          throw Error("Network Rules: incompatible fake-ip-filter-mode");
        d["fake-ip-filter"] = [
          ...new Set([
            ...(c.dns?.["fake-ip-filter"] || []),
            ...e.dns["fake-ip-filter"],
          ]),
        ];
      }
      out.dns = d;
    }
    return out;
  }
  const j = JSON.stringify;
  if (!stash && !full)
    return {
      file: "main.js",
      body:
        "function main(config) {\n  return (" +
        apply.toString() +
        ")(config," +
        j(group) +
        "," +
        j(rules) +
        "," +
        j(extra) +
        ");\n}\n",
    };
  const obj: Record<string, unknown> = full
    ? {
        mode: "rule",
        "proxy-providers": {
          nodes: {
            ...(stash ? {} : { type: "http", path: "./providers/nodes.yaml" }),
            url: o.url,
            interval: 86400,
          },
        },
        "proxy-groups": [
          { name: group, type: "select", use: ["nodes"] },
          ...(advanced
            ? categories.map((k) => ({
                name: "NR-" + k,
                type: "select",
                proxies: [group],
                use: ["nodes"],
              }))
            : []),
        ],
      }
    : {
        name: "Network Rules",
        "arguments-version": 1,
        arguments: {
          exit: { type: "input", title: "主出口策略组", default: group },
        },
      };
  const body =
    Object.entries({ ...obj, ...extra })
      .map(([k, v]) => {
        if (k !== "dns" || !stash || full) return k + ": " + j(v);
        return (
          "dns:\n" +
          Object.entries(dns)
            .map(([key, value]) => {
              if (key === "nameserver" || key === "proxy-server-nameserver")
                return (
                  "  " +
                  key +
                  ": #!replace\n" +
                  (value as string[])
                    .map((item) => "    - " + j(item))
                    .join("\n")
                );
              return "  " + key + ": " + j(value);
            })
            .join("\n")
        );
      })
      .join("\n") +
    "\nrules:\n" +
    rules.map((s) => "  - " + j(s)).join("\n") +
    "\n";
  return { file: full ? o.client + ".yaml" : "network.stoverride", body };
}
