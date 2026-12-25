function main(config) {
  return (function apply(
    c                     ,
    g        ,
    r          ,
    e                     ,
  ) {
    const groups = c["proxy-groups"];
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
  })(config,"PROXY",["DOMAIN-SUFFIX,local,DIRECT","DOMAIN-SUFFIX,localhost,DIRECT","DOMAIN-SUFFIX,home.arpa,DIRECT","IP-CIDR,10.0.0.0/8,DIRECT,no-resolve","IP-CIDR,127.0.0.0/8,DIRECT,no-resolve","IP-CIDR,172.16.0.0/12,DIRECT,no-resolve","IP-CIDR,192.168.0.0/16,DIRECT,no-resolve","IP-CIDR,169.254.0.0/16,DIRECT,no-resolve","IP-CIDR,224.0.0.0/4,DIRECT,no-resolve","IP-CIDR6,::1/128,DIRECT,no-resolve","IP-CIDR6,fc00::/7,DIRECT,no-resolve","IP-CIDR6,fe80::/10,DIRECT,no-resolve","IP-CIDR6,ff00::/8,DIRECT,no-resolve","RULE-SET,nr-global,PROXY","RULE-SET,nr-direct,DIRECT"],{"rule-providers":{"nr-global":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/global.yaml","interval":86400,"path":"./rules/nr-global.yaml"},"nr-direct":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/direct.yaml","interval":86400,"path":"./rules/nr-direct.yaml"}}});
}
