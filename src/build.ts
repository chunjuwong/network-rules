import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  existsSync,
  lstatSync,
  readdirSync,
  unlinkSync,
} from "node:fs";
import { checkEntries } from "./artifacts.ts";
import { dirname, relative, join } from "node:path";
import { isIP } from "node:net";
import { createHash } from "node:crypto";
import { parse, stringify } from "yaml";
import * as v from "valibot";
import {
  callingGateways,
  generate,
  type Catalog,
  type Options,
} from "./engine.ts";
import { suggestGroup } from "./groups.ts";
import { managed, presetLabel } from "./managed.ts";
const raw = v.parse(
  v.record(v.string(), v.string()),
  parse(readFileSync("src/catalog.yaml", "utf8")),
);
raw.domestic += " " + readFileSync("src/data/domestic.txt", "utf8");
const data: Catalog = {},
  seen = new Map<string, string>();
for (const [key, line] of Object.entries(raw)) {
  if (!/^[a-z]+$/.test(key)) throw Error(key);
  data[key] = line.trim().toLowerCase().split(/\s+/).sort();
  for (const d of data[key]) {
    if (
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/.test(d) ||
      seen.has(d) ||
      d.length > 253
    )
      throw Error("invalid or duplicate " + d);
    seen.set(d, key);
  }
}
for (const [d, k] of seen)
  for (const parent of d.split(".").map((_, i) =>
    d
      .split(".")
      .slice(i + 1)
      .join("."),
  )) {
    const key = seen.get(parent);
    if (!key) continue;
    if (
      d.endsWith("." + parent) &&
      key !== k &&
      (["privacy", "domestic"].includes(k) ||
        ["privacy", "domestic"].includes(key))
    )
      throw Error("target conflict " + d);
  }
const files: Record<string, string> = {};
function put(path: string, s: string) {
  if (path.startsWith("rules/") || /^stash\/(domestic|global)\./.test(path))
    s =
      notice
        .split("\n")
        .map((x) => "# " + x)
        .join("\n") +
      "\n" +
      s;
  if (path.endsWith(".stoverride") && base) {
    const key = path
      .slice(6, -11)
      .replace(/-provider$/, "")
      .replace(/-strategies/, "");
    const icon = [
      "standard",
      "filtered",
      "standard-regions",
      "filtered-regions",
    ].includes(key)
      ? key
      : "network";
    s = s.replace(
      /^name: .*$/m,
      (name) =>
        name +
        "\nicon: https://raw.githubusercontent.com/" +
        repo +
        "/main/docs/stash/" +
        icon +
        ".png",
    );
  }
  if (!s.endsWith("\n")) s += "\n";
  if (
    Buffer.byteLength(s) > 2200000 ||
    /PRIVATE KEY|gh[pousr]_\w{20}|github_pat_|[?&](token|key|auth)=|\b[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}\b/i.test(
      s,
    )
  )
    throw Error(
      "unsafe file " + path + " (" + Buffer.byteLength(s) + " bytes)",
    );
  if (/\.(yaml|stoverride)$/.test(path)) parse(s);
  mkdirSync(dirname("dist/" + path), { recursive: true });
  writeFileSync("dist/" + path, s);
  files[path] = createHash("sha256").update(s).digest("hex");
}
const notice = ["v2fly", "gaoyifan"]
  .map((n) =>
    readFileSync("src/data/" + n + ".LICENSE", "utf8")
      .trim()
      .replaceAll("\r", ""),
  )
  .join("\n\n");
put(
  "notices.html",
  "<!doctype html><meta charset=utf-8><title>Third-party licenses</title><pre>" +
    notice +
    "</pre>",
);
const global = Object.entries(data)
  .filter(([k]) => !["domestic", "privacy"].includes(k))
  .flatMap(([, ds]) => ds);
for (const [k, ds] of Object.entries({
  ...data,
  direct: data.domestic,
  global,
}))
  put("rules/" + k + ".yaml", stringify({ payload: ds.map((d) => "+." + d) }));
for (const family of [4, 6]) {
  const name = "ipv" + family;
  const list = readFileSync("src/data/china" + family + ".txt", "utf8")
    .trim()
    .split(/\s+/);
  if (
    list.length < 1000 ||
    list.length > 7000 ||
    new Set(list).size !== list.length
  )
    throw Error("CIDR count");
  for (const prefix of list) {
    const [ip, bits, ...extra] = prefix.split("/");
    if (
      extra.length ||
      isIP(ip) !== family ||
      !/^\d+$/.test(bits) ||
      +bits < (family === 4 ? 8 : 16) ||
      +bits > (family === 4 ? 32 : 128)
    )
      throw Error(prefix);
  }
  data[name] = list;
  put("rules/" + name + ".yaml", stringify({ payload: list }));
}
const repo = process.env.GITHUB_REPOSITORY,
  ref = process.env.CHANNEL;
if (
  ref &&
  (!repo ||
    !/^[-\w.]+\/[-\w.]+$/.test(repo) ||
    !/^(release|beta|v\d+\.\d+\.\d+(?:-beta\.\d+)?)$/.test(ref))
)
  throw Error("invalid repository or channel");
const base = ref ? "https://raw.githubusercontent.com/" + repo + "/" + ref : "";
const opts: Options = {
  client: "stash",
  mode: "overlay",
  group: "PROXY",
  url: "https://example.invalid/nodes",
  privacy: false,
  advanced: false,
  dns: true,
  wifi: false,
  geo: true,
  remote: base,
  notice,
};
const filter = readFileSync("src/data/filter.txt", "utf8").trim().split(/\s+/);
if (
  filter.length < 300 ||
  filter.length > 900 ||
  new Set(filter).size !== filter.length
)
  throw Error("Filter size changed");
for (const d of filter) {
  if (
    !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(d) ||
    global.some((k) => d === k || d.endsWith("." + k) || k.endsWith("." + d))
  )
    throw Error("Unsafe filter " + d);
}
put("rules/filter.yaml", stringify({ payload: filter.map((d) => "+." + d) }));
for (const enabled of [false, true]) {
  const family = enabled ? "filtered" : "standard";
  const title = "Network Rules · " + (enabled ? "过滤版" : "标准版");
  for (const shared of [false, true]) {
    for (const regional of [false, true]) {
      const key =
        family + (shared ? "-strategies" : "") + (regional ? "-regions" : "");
      const label = presetLabel(shared, regional);
      const file = managed(
        data,
        { ...opts, client: "flclash" },
        filter,
        enabled,
        { regional, shared },
      );
      put("flclash/" + title + label + ".js", file);
      for (const explicitProvider of base ? [false, true] : [false]) {
        const body = managed(data, opts, filter, enabled, {
          regional,
          explicitProvider,
          shared,
        });
        put(
          "stash/" +
            key +
            (explicitProvider ? "-provider" : "") +
            ".stoverride",
          body,
        );
      }
    }
  }
}
for (const client of ["stash", "flclash"] as const)
  for (const mode of ["overlay", "profile"] as const) {
    const { body, file } = generate(data, {
      ...opts,
      client,
      mode,
      auto: client === "flclash" && mode === "overlay",
    });
    put(client + "/" + (mode === "profile" ? "template-" : "") + file, body);
  }
for (const k of ["domestic", "global", "privacy"]) {
  const domains = k === "global" ? global : data[k];
  const lines = domains.map(
    (d) =>
      "DOMAIN-SUFFIX," +
      d +
      "," +
      (k === "global"
        ? "$" + "{args.exit}"
        : k === "privacy"
          ? "REJECT"
          : "DIRECT"),
  );
  put(
    "stash/" + k + ".stoverride",
    stringify({
      name: "Network Rules " + k,
      ...(k === "global"
        ? {
            "arguments-version": 1,
            arguments: {
              exit: { type: "input", title: "主出口策略组", default: "PROXY" },
            },
          }
        : {}),
      rules: lines,
    }),
  );
}
// Opt-in only. Do not add probes to any of the routing presets.
const probes = [
  ["main", "🌐 主节点", "network", "#215CA4"],
  ["overseas", "🌍 海外平台", "globe", "#107569"],
  ["fallback", "🐟 漏网之鱼", "fish.fill", "#7251A2"],
];
const payload = readFileSync("src/stash-egress.js", "utf8").replaceAll(
  "\r",
  "",
);
put(
  "panels/stash-egress.stoverride",
  stringify(
    {
      name: "Network Rules · 出口检测",
      desc: "仅供托管版叠加。每 5 分钟向 IPinfo 查询三个出口的国家或地区、城市和 IP。直连时会显示本机公网 IP。",
      tiles: probes.map(([id, group, icon, backgroundColor]) => ({
        name: "nr-egress-v3-" + id,
        argument: group,
        interval: 300,
        title: group.slice(group.indexOf(" ") + 1),
        content: "等待检测",
        icon,
        backgroundColor,
      })),
      "script-providers": Object.fromEntries(
        probes.map(([id]) => ["nr-egress-v3-" + id, { payload }]),
      ),
    },
    { lineWidth: 0 },
  ),
);
const dnsOnly = generate(data, { ...opts, remote: "", geo: false }).body;
put(
  "stash/dns.stoverride",
  dnsOnly
    .split("\nrules:\n")[0]
    .replace('name: "Network Rules"', 'name: "Network Rules DNS"') +
    "\nrules:\n" +
    dnsOnly
      .split("\nrules:\n")[1]
      .split("\n")
      .filter((x) => x.includes("/32,"))
      .join("\n"),
);
const page = readFileSync("src/index.html", "utf8")
  .replace("/*ENTRIES*/", () =>
    JSON.stringify(
      Object.keys(files).filter(
        (path) =>
          path.startsWith("flclash/Network Rules") ||
          (/^stash\/(standard|filtered)[.-]/.test(path) &&
            !path.endsWith("-provider.stoverride")),
      ),
    ),
  )
  .replace("/*NOTICE*/", () => JSON.stringify(notice))
  .replace(
    "/*ENGINE*/",
    () =>
      callingGateways.toString() +
      "\n" +
      suggestGroup.toString() +
      "\n" +
      generate.toString(),
  )
  .replace("/*DATA*/", () => JSON.stringify(data))
  .replace("/*BASE*/", () => JSON.stringify(base));
const { rolldown } = await import("rolldown");
const bundle = await rolldown({ input: "src/import.ts", platform: "browser" });
const { output } = await bundle.generate({ format: "iife", minify: true });
await bundle.close();
const license = readFileSync("node_modules/yaml/LICENSE", "utf8").replaceAll(
  "\r",
  "",
);
put(
  "index.html",
  page.replace(
    "</script></html>",
    () =>
      "</script>\n<script>\n/*! " +
      notice +
      "\n" +
      license +
      " */\n" +
      output[0].code +
      "\n</script></html>",
  ),
);
checkEntries(files, !!base);
// Switching channels in place may leave obsolete provider overlays. Only
// retire a known generated file whose previous manifest still authenticates it.
const old = existsSync("dist/manifest.json")
  ? JSON.parse(readFileSync("dist/manifest.json", "utf8")).files
  : {};
const stale: string[] = [];
for (const entry of readdirSync("dist", {
  recursive: true,
  withFileTypes: true,
})) {
  if (entry.isDirectory()) continue;
  const path = relative("dist", join(entry.parentPath, entry.name)).replaceAll(
    "\\",
    "/",
  );
  if (entry.isSymbolicLink()) throw Error("Unexpected link in dist: " + path);
  if (path === "manifest.json" || Object.hasOwn(files, path)) continue;
  if (
    base ||
    !/^stash\/(standard|filtered)(-strategies)?(-regions)?-provider\.stoverride$/.test(
      path,
    ) ||
    !lstatSync("dist/" + path).isFile() ||
    createHash("sha256")
      .update(readFileSync("dist/" + path))
      .digest("hex") !== old?.[path]
  )
    throw Error("Unexpected or modified output retained: " + path);
  stale.push(path);
}
for (const path of stale) unlinkSync("dist/" + path);
put(
  "manifest.json",
  JSON.stringify(
    {
      count: seen.size,
      optionalFilter: filter.length,
      domestic: data.domestic.length,
      global: global.length,
      ipv4: data.ipv4.length,
      ipv6: data.ipv6.length,
      channel: ref || "offline",
      source: process.env.GITHUB_SHA || "local",
      files,
    },
    null,
    2,
  ),
);
console.log(seen.size, "domains,", Object.keys(files).length, "files");
