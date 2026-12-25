/** Only suggest an unambiguous manual group covering every available input. */
export function suggestGroup(doc: Record<string, any>): string {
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
    const members = new Set<string>(g.proxies ?? []);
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
}
