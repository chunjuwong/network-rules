import { parse } from "yaml";
import { suggestGroup } from "./groups.ts";
type Item = { name: string; type: string; proxies?: string[]; use?: string[] };
function inspect(source: string) {
  const doc = parse(source, { maxAliasCount: 30, uniqueKeys: true });
  const groups: Item[] = doc["proxy-groups"] ?? [],
    nodes: Item[] = doc.proxies ?? [];
  const providers = Object.keys(doc["proxy-providers"] ?? {});
  if (!groups.length && !nodes.length && !providers.length) throw Error();
  if (
    !Array.isArray(groups) ||
    !Array.isArray(nodes) ||
    nodes.length + groups.length > 5000
  )
    throw Error();
  const all = [...groups, ...nodes];
  if (
    all.some(
      (x) => !x || typeof x.name !== "string" || typeof x.type !== "string",
    )
  )
    throw Error();
  const names = new Set(all.map((x) => x.name));
  const warnings = [];
  if (names.size !== all.length) warnings.push("名称重复");
  const missing = new Set<string>();
  const visited = new Set<string>(),
    active = new Set<string>();
  const byName = new Map(groups.map((g) => [g.name, g]));
  function visit(g: Item) {
    if (active.has(g.name)) {
      warnings.push("组引用循环");
      return;
    }
    if (visited.has(g.name)) return;
    active.add(g.name);
    for (const n of g.proxies || []) {
      if (
        !names.has(n) &&
        ![
          "DIRECT",
          "REJECT",
          "REJECT-DROP",
          "PASS",
          "GLOBAL",
          "COMPATIBLE",
        ].includes(n)
      )
        missing.add(n);
      const next = byName.get(n);
      if (next) visit(next);
    }
    for (const key of g.use || [])
      if (!providers.includes(key)) missing.add(key);
    active.delete(g.name);
    visited.add(g.name);
  }
  groups.forEach(visit);
  if (missing.size) warnings.push(missing.size + " 个引用待核对");
  if (
    !doc.rules?.some(
      (r: unknown) => typeof r === "string" && /^(MATCH|FINAL),/i.test(r),
    )
  )
    warnings.push("缺少兜底规则，FlClash 增强不可用");
  if (
    doc.rules?.some((r: unknown) => typeof r === "string" && /,REJECT/.test(r))
  )
    warnings.push("原配置含拦截，需检查规则顺序");
  const labels = [
    ...new Set(
      nodes.flatMap((n) => n.name.match(/\d+(?:\.\d+)?\s*(?:倍|[xX×])/g) || []),
    ),
  ];
  const protocols = [...new Set(nodes.map((x) => x.type))];
  const selected = suggestGroup(doc);
  return {
    selected,
    groups: groups.map((x) => x.name),
    nodes: nodes.map((x) => x.name),
    protocols,
    summary: [
      groups.length + " 组",
      nodes.length + " 个静态节点",
      providers.length + " 个代理集",
      protocols.slice(0, 12).join(" / "),
      labels.length ? "疑似倍率 " + labels.slice(0, 8).join("、") : "",
      ...warnings,
    ]
      .filter(Boolean)
      .join(" · "),
  };
}
const el = (id: string) => document.getElementById(id)!;
const records = new Map<string, ReturnType<typeof inspect>>();
for (const id of ["current", "replacement"]) {
  const input = el(id) as HTMLInputElement;
  input.addEventListener("change", async () => {
    records.delete(id);
    el("comparison").textContent = "";
    const list = el("groups");
    if (id === "current") list.replaceChildren();
    const file = input.files?.[0];
    if (!file) return;
    try {
      if (file.size > 3 * 1024 * 1024) throw Error();
      const r = inspect(await file.text());
      records.set(id, r);
      el(id + "Info").textContent = r.summary;
      if (id === "current") {
        for (const name of r.groups) list.append(new Option(name, name));
        const group = el("group") as HTMLInputElement;
        group.value = r.selected;
        group.dispatchEvent(new Event("input", { bubbles: true }));
        el("currentInfo").textContent += r.selected
          ? " · 已填入主组，请在上方核对"
          : " · 请手选主组";
      }
      const a = records.get("current"),
        b = records.get("replacement");
      if (a && b) {
        const diff = (x: string[], y: string[]) => {
          const set = new Set(y);
          return x.filter((n) => !set.has(n));
        };
        el("comparison").textContent =
          "当前使用但候选订阅中缺少的组名：" +
          (diff(a.groups, b.groups).join("、") || "无") +
          "。静态节点新增 " +
          diff(b.nodes, a.nodes).length +
          "，消失 " +
          diff(a.nodes, b.nodes).length +
          "。新增协议：" +
          (diff(b.protocols, a.protocols).join("、") || "无") +
          "。请重新检查目标组与协议兼容性。";
      }
    } catch {
      el(id + "Info").textContent =
        "无法检查，请选择 3 MB 内的 Clash YAML。未读取远程代理集。";
    } finally {
      input.value = "";
    }
  });
}
import { lookupAddress } from "./address.ts";
Object.assign(window, { lookupAddress });
