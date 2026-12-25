function main(config) {
  return (function apply(
    c                     ,
    g        ,
    r          ,
    e                     ,
    detect                                      ,
  ) {
    const groups = c["proxy-groups"];
    if (g === "" && Array.isArray(groups)) {
      g = detect(c);
      if (!g)
        throw Error(
          "Network Rules: ambiguous target, choose a group in the configuration assistant",
        );
      r = r.map((s) =>
        s.replace(/,__NR_EXIT__(?=,no-resolve$|$)/, () => "," + g),
      );
    }
    if (
      !Array.isArray(groups) ||
      groups.filter((x) => x.name === g).length !== 1
    )
      throw Error("Network Rules: missing or duplicate target group");
    const seen           = [],
      done           = [];
    function visit(n        ) {
      if (seen.includes(n)) throw Error("Network Rules: group cycle");
      if (done.includes(n)) return;
      const x = groups.find((y                  ) => y.name === n);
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
      !c.rules.some((s        ) => /^(MATCH|FINAL),/i.test(s))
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
    const old = c.rules.filter((s        ) => !added.has(s));
    let i = 0;
    while (i < old.length && /,REJECT(-DROP)?(,|$)/i.test(old[i])) i++;
    const out                      = {
      ...c,
      rules: [...old.slice(0, i), ...r, ...old.slice(i)],
    };
    if (e["rule-providers"]) out["rule-providers"] = rp;
    if (e.dns) {
      const d = { ...c.dns, ...e.dns };
      if (e.dns["nameserver-policy"]) {
        delete d.fallback;
        delete d["fallback-filter"];
        delete d["proxy-server-nameserver-policy"];
        delete d["direct-nameserver"];
        delete d["direct-nameserver-follow-policy"];
      }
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
  })(config,"",["DOMAIN-SUFFIX,local,DIRECT","DOMAIN-SUFFIX,localhost,DIRECT","DOMAIN-SUFFIX,home.arpa,DIRECT","IP-CIDR,10.0.0.0/8,DIRECT,no-resolve","IP-CIDR,127.0.0.0/8,DIRECT,no-resolve","IP-CIDR,172.16.0.0/12,DIRECT,no-resolve","IP-CIDR,192.168.0.0/16,DIRECT,no-resolve","IP-CIDR,169.254.0.0/16,DIRECT,no-resolve","IP-CIDR,224.0.0.0/4,DIRECT,no-resolve","IP-CIDR6,::1/128,DIRECT,no-resolve","IP-CIDR6,fc00::/7,DIRECT,no-resolve","IP-CIDR6,fe80::/10,DIRECT,no-resolve","IP-CIDR6,ff00::/8,DIRECT,no-resolve","IP-CIDR,223.5.5.5/32,DIRECT,no-resolve","IP-CIDR,119.29.29.29/32,DIRECT,no-resolve","IP-CIDR,1.1.1.1/32,__NR_EXIT__,no-resolve","IP-CIDR,1.0.0.1/32,__NR_EXIT__,no-resolve","RULE-SET,nr-global,__NR_EXIT__","RULE-SET,nr-direct,DIRECT","RULE-SET,nr-cn-ipv4,DIRECT,no-resolve","RULE-SET,nr-cn-ipv6,DIRECT,no-resolve"],{"rule-providers":{"nr-global":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/v0.0.1/rules/global.yaml","interval":86400,"path":"./rules/nr-global.yaml"},"nr-direct":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/v0.0.1/rules/direct.yaml","interval":86400,"path":"./rules/nr-direct.yaml"},"nr-cn-ipv4":{"type":"http","behavior":"ipcidr","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/v0.0.1/rules/ipv4.yaml","interval":86400,"path":"./rules/nr-cn-ipv4.yaml"},"nr-cn-ipv6":{"type":"http","behavior":"ipcidr","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/v0.0.1/rules/ipv6.yaml","interval":86400,"path":"./rules/nr-cn-ipv6.yaml"}},"dns":{"enable":true,"respect-rules":true,"enhanced-mode":"fake-ip","default-nameserver":["223.5.5.5","119.29.29.29"],"nameserver":["https://1.1.1.1/dns-query","https://1.0.0.1/dns-query"],"proxy-server-nameserver":["223.5.5.5","119.29.29.29"],"nameserver-policy":{"rule-set:nr-direct":["223.5.5.5","119.29.29.29"]}}},function suggestGroup(doc                     )         {
  const groups = doc["proxy-groups"] ?? [],
    nodes = doc.proxies ?? [],
    providers = Object.keys(doc["proxy-providers"] ?? {});
  if (
    !Array.isArray(groups) ||
    !Array.isArray(nodes) ||
    (!nodes.length && !providers.length)
  )
    return "";
  const names = [...nodes, ...groups].map((x) => x?.name);
  if (
    names.some((n) => typeof n !== "string" || !n.trim()) ||
    new Set(names).size !== names.length
  )
    return "";
  const candidates = groups.filter((g) => {
    if (
      g.type !== "select" ||
      g.filter ||
      g["exclude-filter"] ||
      g["exclude-type"] ||
      g.name.trim() !== g.name ||
      /[,#$\r\n]/.test(g.name) ||
      /^(DIRECT|GLOBAL|PASS|REJECT|REJECT-DROP)$/i.test(g.name)
    )
      return false;
    if (!Array.isArray(g.proxies ?? []) || !Array.isArray(g.use ?? []))
      return false;
    const members = new Set        (g.proxies ?? []);
    if ([...members].some((k) => /^(DIRECT|PASS|REJECT|REJECT-DROP)$/i.test(k)))
      return false;
    const use = new Set(g.use ?? []);
    return (
      (g["include-all"] === true ||
        g["include-all-proxies"] === true ||
        nodes.every((n) => members.has(n.name))) &&
      (g["include-all"] === true ||
        g["include-all-providers"] === true ||
        providers.every((p) => use.has(p)))
    );
  });
  return candidates.length === 1 ? candidates[0].name : "";
});
}
