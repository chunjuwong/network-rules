import assert from "node:assert/strict";
import { runInNewContext } from "node:vm";
import fs from "node:fs";
import net from "node:net";
import dgram from "node:dgram";
import { Resolver } from "node:dns/promises";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import { stringify } from "yaml";
import path from "node:path";
import { createServer } from "node:http";
import { randomBytes } from "node:crypto";
import { freePort } from "./probe-port.mjs";
const host = "127.0.0.1",
  dir = fs.mkdtempSync(path.resolve("private-call-")),
  bin = process.env.CONCORD || "concord";
const gateway = "epdg.epc.mnc260.mcc310.pub.3gppnetwork.org",
  other = "epdg.epc.mnc001.mcc000.pub.3gppnetwork.org",
  ip = "192.0.2.77";
const keep = [],
  results = [],
  contacts = [];
async function udp() {
  let s = dgram.createSocket("udp4");
  s.bind(0, host);
  await once(s, "listening");
  keep.push(s);
  return s;
}
const fake = await udp(),
  dnsPort = await freePort();
const localQueries = [];
fake.on("message", (m, r) => {
  let p = 12;
  const labels = [];
  while (m[p]) {
    labels.push(m.subarray(p + 1, p + 1 + m[p]).toString());
    p += m[p] + 1;
  }
  localQueries.push([labels.join("."), m.readUInt16BE(p + 1)]);
  const q = Buffer.from(m.subarray(0, p + 5));
  q.writeUInt16BE(0x8180, 2);
  q.writeUInt16BE(0, 10);
  const isA = m.readUInt16BE(p + 1) === 1;
  if (isA) q.writeUInt16BE(1, 6);
  fake.send(
    isA
      ? Buffer.concat([
          q,
          Buffer.from("c00c000100010000003c0004c000024d", "hex"),
        ])
      : q,
    r.port,
    r.address,
  );
});
const live = process.argv.includes("--live");
const tcpHits = [];
const mocks = [];
for (const name of live
  ? ["HK 01", "NATIVE", "US 01"]
  : ["RELAY", "NATIVE", "FALLBACK"]) {
  const receiver = await udp(),
    up = receiver.address().port;
  receiver.on("message", (b) => {
    contacts.push([name, b.at(-1)]);
  });
  const server = net.createServer((s) => {
    s.on("error", () => {});
    s.once("data", () => {
      s.write(Buffer.from([5, 0]));
      s.once("data", (b) => {
        if (b[1] === 1) {
          const target =
            b[3] === 1
              ? [...b.subarray(4, 8)].join(".")
              : b.subarray(5, 5 + b[4]).toString();
          tcpHits.push({ name, target, port: b.readUInt16BE(b.length - 2) });
          s.destroy();
        } else
          s.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, up >> 8, up & 255]));
      });
    });
  });
  server.listen(0, host);
  await once(server, "listening");
  keep.push(server);
  mocks.push({
    name,
    type: "socks5",
    server: host,
    port: server.address().port,
    udp: true,
  });
}
const port = await freePort([dnsPort]);
const rtc = live || process.argv.includes("--rtc");
const script = fs.readFileSync(
  rtc
    ? "dist/flclash/Network Rules · 标准版带地区.js"
    : "dist/flclash/Network Rules · 过滤版带策略和地区.js",
  "utf8",
);
const doc = runInNewContext(
  script + ";main({proxies:input})",
  { input: mocks },
  { timeout: 2000 },
);
const egress = rtc || process.argv.includes("--egress");
const locked = process.argv.includes("--locked");
const chosen = process.argv.includes("--alternate") ? "RELAY" : "FALLBACK";
const groups = doc["proxy-groups"];
const group = (name) => groups.find((g) => g.name === name);
const nz = "epdg.epc.mnc001.mcc530.pub.3gppnetwork.org";
const local = host + ":" + fake.address().port;
// Model a manual Tello selection. Observe the direct branch via a local
// recorder to avoid sending a single packet to any actual carrier.
assert.deepEqual([...group("🟢 DIRECT").proxies], ["DIRECT"]);
assert.deepEqual([...group("⛔ REJECT").proxies], ["REJECT"]);
// Record the original alias separately for a real loopback transport check.
const alias = { ...group("🟢 DIRECT"), name: "local-direct-control" };
if (!live) {
  groups.push(alias);
  group("🟢 DIRECT").proxies = ["NATIVE"];
}
const localServers = await Promise.all(
  ["direct", "reject"].map(async (label) => {
    const server = net.createServer((s) => {
      s.on("error", () => {});
      s.end("reached-" + label);
    });
    server.listen(0, host);
    await once(server, "listening");
    keep.push(server);
    return server;
  }),
);
async function checkAction(i) {
  const target = localServers[i].address().port;
  const s = net.createConnection(port, host);
  s.setTimeout(2000, () => s.destroy(new Error("local action timed out")));
  await once(s, "connect");
  s.write(Buffer.from([5, 1, 0]));
  await once(s, "data");
  const result = new Promise((ok, fail) => {
    let data = Buffer.alloc(0);
    s.on("data", (b) => {
      data = Buffer.concat([data, b]);
      if (data.includes("reached-")) s.destroy();
    });
    s.on("error", (e) => {
      if (e.code !== "ECONNRESET" || !i) fail(e);
    });
    s.on("close", () => ok(data));
  });
  s.write(Buffer.from([5, 1, 0, 1, 127, 0, 0, 1, target >> 8, target & 255]));
  const reply = await result;
  if (i) assert(!reply.includes("reached-"));
  else assert(reply.includes("reached-direct"));
}

if (egress && !locked && !live) {
  group("🌐 主节点").proxies = ["🎯 节点 | 自定义 01"];
  group("🎯 节点 | 自定义 01").proxies = [chosen];
} else if (!locked && !live) {
  group("📞 通话 | Tello").proxies = ["🎯 节点 | 自定义 02"];
  group("🎯 节点 | 自定义 01").proxies = ["FALLBACK"];
  group("🎯 节点 | 自定义 02").proxies = ["RELAY"];
  group("🌐 主节点").proxies = ["🎯 节点 | 自定义 01"];
  group("📞 通话 | One NZ").proxies = ["🟢 DIRECT"];
}
const cfg = {
  "socks-port": port,
  mode: "rule",
  "log-level": "info",
  "geo-auto-update": false,
  ipv6: false,
  dns: {
    enable: true,
    listen: host + ":" + dnsPort,
    "enhanced-mode": doc.dns["enhanced-mode"],
    "fake-ip-filter": doc.dns["fake-ip-filter"],
    nameserver: [local],
    "default-nameserver": [host],
    "nameserver-policy": Object.fromEntries(
      doc.dns["fake-ip-filter"].map((h) => [h, [local]]),
    ),
  },
  proxies: mocks,
  "proxy-groups": groups,
  rules: [
    "DST-PORT," + localServers[0].address().port + ",local-direct-control",
    "DST-PORT," + localServers[1].address().port + ",⛔ REJECT",
    ...doc.rules.filter(
      (r) => r.startsWith("DOMAIN,") || r.startsWith("MATCH,"),
    ),
  ],
};
const domains = ["api.openai.com", "api.ipify.org", "probe.invalid"];
if (egress) {
  // Exercise the published rule-set format without contacting remote servers.
  if (doc["rule-providers"]) {
    cfg["rule-providers"] = {};
    for (const [key, entry] of Object.entries(doc["rule-providers"])) {
      const name = path.posix.basename(new URL(entry.url).pathname);
      assert(/^(direct|global|filter|ipv4|ipv6)\.yaml$/.test(name));
      fs.copyFileSync(path.join("dist", "rules", name), path.join(dir, name));
      cfg["rule-providers"][key] = {
        type: "file",
        behavior: entry.behavior,
        path: "./" + name,
      };
    }
  }
  cfg.rules = doc.rules.map((r) =>
    r.includes("127.0.0.0/8") ? r : r.replace(/,DIRECT(?=,|$)/, ",NATIVE"),
  );
  cfg.dns = {
    ...doc.dns,
    // An earlier rule-set policy can take precedence over a later exact name.
    // Use the local upstream for the whole domestic set, even on remote builds.
    "nameserver-policy": {
      ...Object.fromEntries(
        Object.keys(doc.dns["nameserver-policy"]).map((key) => [key, [local]]),
      ),
      ...Object.fromEntries(domains.map((h) => [h, [local]])),
    },
    listen: cfg.dns.listen,
    "fake-ip-filter": [...doc.dns["fake-ip-filter"], "+.example.org"],
  };
}
// Give the final MATCH a different mock transport from the primary selection.
// The synthetic DNS answers only enable SOCKS UDP. They do not select an exit.
const otherExit = chosen === "RELAY" ? "FALLBACK" : "RELAY";
const rtcCases = [
  ["stun.l.google.com", 19302, chosen],
  ["stun.voip.blackberry.com", 3478, chosen],
  ["global.stun.twilio.com", 3478, chosen],
  ["stun.cloudflare.com", 3478, chosen],
  ["stun2.example.invalid", 3478, chosen],
  ["eu.turn.example.invalid", 5349, chosen],
  ["stun2.example.invalid", 443, otherExit],
  ["game.example.invalid", 3478, otherExit],
  ["return.example.invalid", 5349, otherExit],
  ["192.0.2.78", 3478, otherExit],
  ["game.example.invalid", 500, otherExit],
  ["game.example.invalid", 4500, otherExit],
  ["stun.qq.com", 3478, "NATIVE"],
];
if (rtc) {
  if (!locked && !live) {
    group("🎯 节点 | 自定义 02").proxies = [otherExit];
    group("🐟 漏网之鱼").proxies = ["🎯 节点 | 自定义 02"];
  }
  for (const [h, , expected] of rtcCases)
    if (!net.isIP(h) && expected !== "NATIVE")
      cfg.dns["nameserver-policy"][h] = [local];
}
const secret = randomBytes(24).toString("hex");
let controller,
  endpoint,
  refresh = 200,
  requests = 0,
  version = 1;
if (live) {
  controller = host + ":" + (await freePort([port, dnsPort]));
  Object.assign(cfg, { "external-controller": controller, secret });
  const http = createServer((req, res) => {
    if (req.url === "/stall") return;
    if (req.url === "/rules") {
      requests++;
      res
        .writeHead(refresh)
        .end(
          refresh === 200
            ? "payload:\n  - refresh" + version + ".invalid\n"
            : "unavailable",
        );
    } else res.writeHead(204).end();
  });
  http.listen(0, host);
  await once(http, "listening");
  keep.push(http);
  endpoint = "http://" + host + ":" + http.address().port;
  // Only this isolated provider can be updated, always via loopback.
  cfg["rule-providers"] ??= {};
  cfg["rule-providers"].probe = {
    type: "http",
    behavior: "domain",
    path: "./probe.yaml",
    url: endpoint + "/rules",
    interval: 86400,
  };
  cfg.rules.unshift("RULE-SET,probe,NATIVE");
  for (const h of ["refresh1.invalid", "refresh2.invalid"])
    cfg.dns["nameserver-policy"][h] = [local];
}
const file = path.join(dir, "cfg.yaml");
fs.writeFileSync(file, stringify(cfg));
const core = spawn(bin, ["run", "-c", file, "-d", dir], {
  cwd: dir,
  windowsHide: true,
  stdio: ["ignore", "pipe", "pipe"],
});
let log = "";
for (const stream of [core.stderr, core.stdout])
  stream.on("data", (d) => (log += d));
const query = new Resolver({ timeout: 900, tries: 1 });
query.setServers([host + ":" + dnsPort]);
async function test(h, p, id) {
  const s = net.createConnection(port, host);
  s.on("error", () => {});
  await once(s, "connect");
  s.write(Buffer.from([5, 1, 0]));
  await once(s, "data");
  s.write(Buffer.from([5, 3, 0, 1, 0, 0, 0, 0, 0, 0]));
  const [resp] = await once(s, "data");
  const sock = await udp();
  const dest = net.isIPv4(h)
    ? [1, ...h.split(".").map(Number)]
    : [3, h.length, ...Buffer.from(h)];
  sock.send(
    Buffer.from([0, 0, 0, ...dest, p >> 8, p & 255, 0, 0, 0, id]),
    resp.readUInt16BE(resp.length - 2),
    host,
  );
  for (let n = 0; n < 35 && !contacts.some((x) => x[1] === id); n++)
    await wait(25);
  results.push({
    id,
    h,
    p,
    branch: contacts.find((x) => x[1] === id)?.[0] || "none",
  });
  s.destroy();
}
async function tcp(h, destinationPort = 8443) {
  const s = net.createConnection(port, host);
  s.setTimeout(2200, () => s.destroy());
  await once(s, "connect");
  s.write(Buffer.from([5, 1, 0]));
  await once(s, "data");
  s.on("error", () => {});
  const end = new Promise((done) => s.once("close", done));
  s.resume();
  s.write(
    Buffer.from([
      5,
      1,
      0,
      3,
      h.length,
      ...Buffer.from(h),
      destinationPort >> 8,
      destinationPort & 255,
    ]),
  );
  await end;
}
try {
  await wait(egress ? 2500 : 1400);
  if (core.exitCode !== null) throw Error(log.slice(-450));
  if (live) {
    await checkLive();
  } else if (rtc) {
    let id = 30;
    for (const [hostName, dst, expected] of rtcCases) {
      if (locked && expected !== chosen) continue;
      let address = hostName;
      if (process.argv.includes("--fake-ip") && !net.isIP(hostName)) {
        [address] = await query.resolve4(hostName);
        assert.match(address, /^198[.](18|19)[.]/);
      }
      await test(address, dst, ++id);
      if (process.env.DEBUG_EGRESS)
        console.log(
          results.at(-1),
          log
            .split("\n")
            .filter((line) => line.includes(hostName))
            .slice(-3),
        );
      assert.equal(
        results.at(-1).branch,
        locked ? "none" : expected,
        hostName + ":" + dst,
      );
    }
    if (!locked) {
      await tcp("eu.turn.example.invalid", 5349);
      await tcp("www.example.invalid", 443);
      assert(
        tcpHits.some(
          (t) => t.target === "eu.turn.example.invalid" && t.name === chosen,
        ),
      );
      assert(
        tcpHits.some(
          (t) => t.target === "www.example.invalid" && t.name === otherExit,
        ),
      );
    }
    await query.resolve4("probe.example.org").catch(() => {});
    await wait(350);
    if (locked) {
      assert.deepEqual(contacts, []);
      assert.deepEqual(tcpHits, []);
      for (const [h, p, expected] of rtcCases)
        if (expected === chosen)
          assert(
            log
              .split("\n")
              .some(
                (line) =>
                  line.includes(h + ":" + p) && line.includes("[REJECT]"),
              ),
            h,
          );
    } else
      for (const addr of ["1.1.1.1", "1.0.0.1"]) {
        const probes = tcpHits.filter(
          (t) => t.target === addr && t.port === 443,
        );
        assert(probes.length && probes.every((t) => t.name === chosen));
      }
    console.log(
      "RTC mock routing",
      locked ? "locked" : chosen,
      results.length,
      "UDP controls passed",
    );
  } else if (egress) {
    for (const [index, h] of domains.entries()) {
      await tcp(h);
      await test(h, 443, 21 + index);
    }
    await query.resolve4("probe.example.org").catch(() => {});
    await wait(350);
    if (process.env.DEBUG_EGRESS)
      console.log(
        tcpHits.slice(0, 8),
        contacts,
        log.split("\n").filter((l) => l.includes("[UDP]")),
      );
    for (const h of domains)
      assert(
        log
          .split("\n")
          .some(
            (line) =>
              line.includes("[UDP]") &&
              line.includes(h + ":443") &&
              line.includes("[" + (locked ? "REJECT" : chosen) + "]"),
          ),
        "missing UDP decision for " + h,
      );
    const doh = tcpHits.filter((t) => t.port === 443);
    const app = tcpHits.filter((t) => t.port === 8443);
    if (locked) {
      assert.deepEqual(tcpHits, []);
      assert.deepEqual(contacts, []);
    } else {
      for (const h of domains)
        assert(
          app.some((t) => t.target === h),
          JSON.stringify(tcpHits),
        );
      assert(
        ["1.1.1.1", "1.0.0.1"].every((ip) => doh.some((t) => t.target === ip)),
        JSON.stringify(tcpHits),
      );
      assert(
        tcpHits.every((t) => t.name === chosen),
        JSON.stringify(tcpHits),
      );
    }
    assert.deepEqual(
      results.map((r) => r.branch),
      domains.map(() => (locked ? "none" : chosen)),
    );
    console.log(
      "managed TCP / UDP / DoH mock destination:",
      locked ? "REJECT" : chosen,
    );
  } else {
    await checkAction(0);
    await checkAction(1);
    console.log("loopback DIRECT/REJECT controls passed");
    if (locked) {
      // All outbound transports are local recorders, including the DIRECT alias.
      await test(gateway, 500, 11);
      await test(nz, 4500, 12);
      await test("192.0.2.78", 4500, 13);
      assert.deepEqual(
        results.map((r) => r.branch),
        ["none", "none", "none"],
      );
      assert.deepEqual(contacts, []);
      console.log("no UDP delivery for untouched Tello, One NZ or MATCH");
    } else {
      await test(ip, 500, 1);
      const answer = await query.resolve4(gateway);
      await test(ip, 500, 2);
      await test(ip, 4500, 3);
      await test(gateway, 500, 4);
      await test(gateway, 4500, 5);
      const control = await query.resolve4(other);

      await test("192.0.2.78", 4500, 6);
      await test(nz, 500, 7);
      await test(nz, 4500, 8);
      assert.deepEqual(await query.resolve4(nz), [ip]);
      await test(ip, 4500, 9);
      assert.deepEqual(answer, [ip]);
      assert.match(control[0], /^198[.]18[.]/);
      assert.deepEqual(
        results.map((r) => r.branch),
        [
          "FALLBACK",
          "RELAY",
          "RELAY",
          "RELAY",
          "RELAY",
          "FALLBACK",
          "NATIVE",
          "NATIVE",
          "NATIVE",
        ],
      );

      console.log("9 local UDP selections and DNS controls passed");
    }
  }
} finally {
  if (core.exitCode === null) {
    core.kill();
    await once(core, "exit");
  }
  for (const x of keep) {
    x.closeAllConnections?.();
    x.close();
  }
  query.cancel();
  fs.rmSync(dir, { recursive: true, force: true });
}

async function checkLive() {
  const api = (path, method = "GET", name) =>
    fetch("http://" + controller + path, {
      method,
      headers: {
        authorization: "Bearer " + secret,
        "content-type": "application/json",
      },
      body: name ? JSON.stringify({ name }) : undefined,
      signal: AbortSignal.timeout(4500),
      redirect: "error",
    });
  const key = (name) => "/proxies/" + encodeURIComponent(name);
  const read = async (name) => {
    const r = await api(key(name));
    assert.equal(r.status, 200, name);
    return r.json();
  };
  const select = async (name, value) => {
    const r = await api(key(name), "PUT", value);
    assert.equal(r.status, 204, name + " -> " + value + " " + (await r.text()));
    assert.equal((await read(name)).now, value);
  };
  const main = "🌐 主节点",
    match = "🐟 漏网之鱼",
    slot = "🎯 节点 | 自定义 01",
    rejected = "⛔ REJECT";
  const region = (code) =>
    groups.find(
      (g) => g.name.startsWith("🌐 地区 |") && g.proxies.includes(code),
    ).name;
  const us = region("US 01"),
    hk = region("HK 01");
  for (const g of groups)
    assert.equal((await read(g.name)).now, g.proxies[0], g.name);
  assert.equal(
    (await read("🟢 DIRECT")).testUrl,
    "https://connect.rom.miui.com/generate_204",
  );
  for (const name of ["DIRECT", "🟢 DIRECT"]) {
    const delay = (path) =>
      api(
        key(name) +
          "/delay?timeout=550&url=" +
          encodeURIComponent(endpoint + path),
      );
    for (const path of ["/ok", "/stall", "/ok"]) {
      const response = await delay(path);
      assert.equal(
        response.ok,
        path !== "/stall",
        name + path + " " + (await response.text()),
      );
    }
  }
  console.log("live defaults and DIRECT 204 / timeout / recovery passed");
  let id = 80;
  const route = async (h, p, expected) => {
    const offset = log.length;
    await test(h, p, ++id);
    const lines = log
      .slice(offset)
      .split("\n")
      .filter((line) => line.includes(h + ":" + p));
    if (process.env.DEBUG_EGRESS)
      console.log(h, expected, log.slice(offset).slice(-260));
    assert.equal(
      results.at(-1).branch,
      expected,
      h + " " + lines.slice(-2).join(" "),
    );
    if (expected === "none")
      assert(
        lines.some((l) => l.includes("[REJECT]")),
        h + " missing rejection",
      );
  };
  const stun = "stun.voip.blackberry.com",
    unknown = "game.example.invalid";
  await select(hk, "HK 01");
  await select(match, hk);
  await route(stun, 3478, "none");
  await route(unknown, 3478, "HK 01");
  await select(main, us);
  await route(stun, 3478, "none");
  await select(us, "US 01");
  // Substitute only the upstream transports. TXT avoids synthetic A answers.
  const offset = tcpHits.length;
  for (const h of [
    "printer.home.arpa",
    "printer.local",
    "localtest.localhost",
    "www.apple.com.cn",
    "login.partner.microsoftonline.cn",
    "login.chinacloudapi.cn",
    "mooncake.ecs.office.com",
  ]) {
    await assert.rejects(query.resolveTxt(h), { code: "ENODATA" });
    assert(
      localQueries.some(([name, type]) => name === h && type === 16),
      h,
    );
  }
  assert.deepEqual(tcpHits.slice(offset), []);
  console.log("LAN and mainland TXT policy matching passed");
  await route(stun, 3478, "US 01");
  await route(unknown, 3478, "HK 01");
  const google = groups.find((g) => g.name.endsWith(" 平台 | Google")).name;
  await select(google, rejected);
  await route("stun.l.google.com", 19302, "none");
  await select(google, main);
  await route("stun.l.google.com", 19302, "US 01");
  await route(gateway, 4500, "none");
  await route(nz, 500, "none");
  await route("stun.qq.com", 3478, "NATIVE");
  for (const h of [
    "www.apple.com.cn",
    "login.partner.microsoftonline.cn",
    "login.chinacloudapi.cn",
    "mooncake.ecs.office.com",
  ])
    await route(h, 443, "NATIVE");
  await select(main, slot);
  await route(stun, 3478, "none");
  for (const code of ["HK 01", "US 01"]) {
    await select(slot, code);
    await route(stun, 3478, code);
    const offset = tcpHits.length;
    await tcp("eu.turn.example.invalid", 5349);
    assert.deepEqual(
      tcpHits
        .slice(offset)
        .filter((t) => t.port === 5349)
        .map((t) => t.name),
      [code],
    );
    const at = tcpHits.length;
    await query.resolveTxt("switch" + id + ".example.org").catch(() => {});
    await wait(250);
    const dns = tcpHits.slice(at).filter((t) => t.port === 443);
    assert(
      dns.length && dns.every((t) => t.name === code),
      JSON.stringify(dns),
    );
  }
  await select(match, rejected);
  await route(unknown, 3478, "none");
  await route(stun, 3478, "US 01");
  await select(main, rejected);
  await route(stun, 3478, "none");
  console.log(
    "live region, slot, separate MATCH, call locks and re-lock passed",
  );
  for (const status of [200, 503, 200]) {
    refresh = status;
    const before = requests;
    const response = await api("/providers/rules/probe", "PUT");
    assert(requests > before);
    assert.equal(response.ok, status === 200, await response.text());
    await route("refresh" + version + ".invalid", 443, "NATIVE");
    if (status === 503) version = 2;
  }
  await route("refresh1.invalid", 443, "none");
  console.log("local rule update 200 / 503 / recovery passed");
}
