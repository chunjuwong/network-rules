// Compare the managed domain decisions of inline profiles with the same
// snapshot expanded from providers. This models first match, not packet I/O.
import vm from "node:vm";
import fs from "node:fs";
import assert from "node:assert/strict";
import { parse } from "yaml";
const [offline, remote] = process.argv.slice(2);
assert(offline && remote, "expected offline and beta directories");
const cache = {};
const zones = new Set([
  "printer.home.arpa",
  "stun.voip.blackberry.com",
  "notgoogle.com",
  "login.microsoftonline.com",
  "probe.example.invalid",
]);
const data = (k) =>
  (cache[k] ??= parse(fs.readFileSync(remote + "/rules/" + k, "utf8")).payload);
const get = (root, file) => {
  const raw = fs.readFileSync(root + "/" + file, "utf8");
  const doc = file.endsWith(".js")
    ? vm.runInNewContext(raw + ";main({})", {}, { timeout: 5000 })
    : parse(raw);
  const names = new Map(),
    suffixes = new Map(),
    ip = [],
    other = [];
  let i = 0;
  function put(map, h, target) {
    zones.add(h);
    if (!map.has(h)) map.set(h, [i++, target]);
  }
  const sets = doc["rule-providers"];
  for (const r of doc.rules) {
    const [kind, n, t, extra] = r.split(",");
    if (kind === "DOMAIN-SUFFIX") put(suffixes, n, t);
    else if (kind === "DOMAIN") put(names, n, t);
    else if (kind === "RULE-SET") {
      const k = sets[n].url.split("/").at(-1);
      assert.match(k, /^(direct|global|filter|ipv4|ipv6)\.yaml$/);
      if (k.startsWith("ipv")) for (const p of data(k)) ip.push([p, t, extra]);
      else for (const d of data(k)) put(suffixes, d.replace(/^\+\./, ""), t);
    } else if (kind.startsWith("IP-CIDR")) ip.push([n, t, extra]);
    else other.push(r);
  }
  const dns = doc.dns["nameserver-policy"];
  // Each domain trie prefers the longest suffix. A rule set separates
  // successive tries in Concord. Compare effective answers, not YAML order.
  const blocks = [new Map()];
  for (const [k, v] of Object.entries(dns)) {
    if (k.startsWith("rule-set:")) {
      const id = k.slice("rule-set:".length);
      const fileName = sets[id].url.split("/").at(-1);
      const set = new Map();
      for (const d of data(fileName)) set.set(d, v);
      blocks.push(set, new Map());
    } else {
      zones.add(k.replace(/^\+\./, ""));
      blocks.at(-1).set(k, v);
    }
  }
  const resolver = (h) => {
    for (const map of blocks) {
      if (map.has(h)) return map.get(h);
      for (
        let d = h;
        d;
        d = d.includes(".") ? d.slice(d.indexOf(".") + 1) : ""
      ) {
        const hit = map.get("+." + d);
        if (hit) return hit;
      }
    }
    return doc.dns.nameserver;
  };
  const route = (h) => {
    let hit = names.get(h);
    for (let d = h; d; d = d.includes(".") ? d.slice(d.indexOf(".") + 1) : "") {
      const s = suffixes.get(d);
      if (s && (!hit || s[0] < hit[0])) hit = s;
    }
    return hit?.[1] || "no domain rule";
  };
  return { route, resolver, ip, other };
};
const manifest = JSON.parse(fs.readFileSync(offline + "/manifest.json"));
const online = JSON.parse(fs.readFileSync(remote + "/manifest.json"));
assert.equal(manifest.channel, "offline");
assert.equal(online.channel, "beta");
assert.equal(manifest.source, online.source);
for (const k of ["filter", "global", "direct", "ipv4", "ipv6"]) {
  const path = "rules/" + k + ".yaml";
  assert.equal(manifest.files[path], online.files[path], path);
  if (!k.startsWith("ipv"))
    for (const h of data(k + ".yaml")) zones.add(h.replace(/^\+\./, ""));
}
let n = 0,
  checked = 0;
for (const file of Object.keys(manifest.files).filter((k) =>
  /^(flclash\/Network [^/\\]+\.js|stash\/(standard|filtered)[a-z-]*\.stoverride)$/.test(
    k,
  ),
)) {
  const a = get(remote, file),
    b = get(offline, file);
  assert.deepEqual(a.other, b.other);
  assert.equal(
    JSON.stringify(a.ip) === JSON.stringify(b.ip),
    true,
    "cidrs " + file + " " + a.ip.length + " " + b.ip.length,
  );
  for (const h of zones)
    for (const x of [h, "sub." + h]) {
      assert.equal(a.route(x), b.route(x), x + " " + file);
      assert.equal(
        JSON.stringify(a.resolver(x)),
        JSON.stringify(b.resolver(x)),
        "DNS " + x + " " + file,
      );
      checked++;
    }
  n++;
}
assert.equal(n, 16);
console.log({ entries: n, domains: zones.size, comparisons: checked });
