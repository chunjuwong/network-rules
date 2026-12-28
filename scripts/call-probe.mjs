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
  dnsPort = (await udp()).address().port;
keep.pop().close();
fake.on("message", (m, r) => {
  let p = 12;
  while (m[p]) p += m[p] + 1;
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
const mocks = [];
for (const name of ["RELAY", "NATIVE", "FALLBACK"]) {
  const receiver = await udp(),
    up = receiver.address().port;
  receiver.on("message", (b) => {
    contacts.push([name, b.at(-1)]);
  });
  const server = net.createServer((s) => {
    s.on("error", () => {});
    s.once("data", () => {
      s.write(Buffer.from([5, 0]));
      s.once("data", () =>
        s.write(Buffer.from([5, 0, 0, 1, 127, 0, 0, 1, up >> 8, up & 255])),
      );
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
const tmp = net.createServer();
tmp.listen(0, host);
await once(tmp, "listening");
const port = tmp.address().port;
await new Promise((ok) => tmp.close(ok));

const script = fs.readFileSync(
  "dist/flclash/Network Rules · 过滤版带平台和地区.js",
  "utf8",
);
const doc = runInNewContext(
  script + ";main({proxies:input})",
  { input: mocks },
  { timeout: 2000 },
);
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
groups.push(alias);
group("🟢 DIRECT").proxies = ["NATIVE"];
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

group("📞 通话 | Tello").proxies = ["🎯 节点 | 自定义 02"];
group("🎯 节点 | 自定义 01").proxies = ["FALLBACK"];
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
try {
  await wait(1400);
  if (core.exitCode !== null) throw Error(log.slice(-450));
  await checkAction(0);
  await checkAction(1);
  console.log("loopback DIRECT/REJECT controls passed");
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
} finally {
  if (core.exitCode === null) {
    core.kill();
    await once(core, "exit");
  }
  for (const x of keep) x.close();
  query.cancel();
  fs.rmSync(dir, { recursive: true, force: true });
}
