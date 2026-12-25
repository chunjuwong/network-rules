function main(config) {
  return (function nodesOnly(c                     , policy                     ) {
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
        /^(NR-Main|DIRECT|REJECT|REJECT-DROP|PASS|GLOBAL)$/i.test(n),
    ) ||
    new Set(names).size !== names.length
  )
    throw Error("Network Rules: reserved or duplicate node name");
  const main                          = { name: "NR-Main", type: "select" };
  if (names.length) main.proxies = names;
  if (providers.length) main.use = providers;
  const result                          = { ...policy, "proxy-groups": [main] };
  if (names.length) result.proxies = kept;
  if (providers.length) result["proxy-providers"] = sources;
  return result;
})(config,{"mode":"rule","rule-providers":{"nr-global":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/global.yaml","interval":86400,"path":"./rules/nr-global.yaml"},"nr-direct":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/direct.yaml","interval":86400,"path":"./rules/nr-direct.yaml"},"nr-cn-ipv4":{"type":"http","behavior":"ipcidr","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/ipv4.yaml","interval":86400,"path":"./rules/nr-cn-ipv4.yaml"},"nr-cn-ipv6":{"type":"http","behavior":"ipcidr","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/ipv6.yaml","interval":86400,"path":"./rules/nr-cn-ipv6.yaml"},"nr-filter":{"type":"http","behavior":"domain","url":"https://raw.githubusercontent.com/chunjuwong/network-rules/beta/rules/filter.yaml","interval":86400,"path":"./rules/nr-filter.yaml"}},"dns":{"enable":true,"respect-rules":true,"enhanced-mode":"fake-ip","default-nameserver":["223.5.5.5","119.29.29.29"],"nameserver":["https://1.1.1.1/dns-query","https://1.0.0.1/dns-query"],"proxy-server-nameserver":["223.5.5.5","119.29.29.29"],"nameserver-policy":{"rule-set:nr-direct":["223.5.5.5","119.29.29.29"]}},"rules":["DOMAIN-SUFFIX,local,DIRECT","DOMAIN-SUFFIX,localhost,DIRECT","DOMAIN-SUFFIX,home.arpa,DIRECT","IP-CIDR,10.0.0.0/8,DIRECT,no-resolve","IP-CIDR,127.0.0.0/8,DIRECT,no-resolve","IP-CIDR,172.16.0.0/12,DIRECT,no-resolve","IP-CIDR,192.168.0.0/16,DIRECT,no-resolve","IP-CIDR,169.254.0.0/16,DIRECT,no-resolve","IP-CIDR,224.0.0.0/4,DIRECT,no-resolve","IP-CIDR6,::1/128,DIRECT,no-resolve","IP-CIDR6,fc00::/7,DIRECT,no-resolve","IP-CIDR6,fe80::/10,DIRECT,no-resolve","IP-CIDR6,ff00::/8,DIRECT,no-resolve","IP-CIDR,223.5.5.5/32,DIRECT,no-resolve","IP-CIDR,119.29.29.29/32,DIRECT,no-resolve","IP-CIDR,1.1.1.1/32,NR-Main,no-resolve","IP-CIDR,1.0.0.1/32,NR-Main,no-resolve","RULE-SET,nr-filter,REJECT","RULE-SET,nr-global,NR-Main","RULE-SET,nr-direct,DIRECT","RULE-SET,nr-cn-ipv4,DIRECT,no-resolve","RULE-SET,nr-cn-ipv6,DIRECT,no-resolve","MATCH,NR-Main"]});
}
