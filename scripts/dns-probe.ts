import { createServer } from "node:net";
import { createSocket } from "node:dgram";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { once } from "node:events";
import { setTimeout as delay } from "node:timers/promises";
import { parse, stringify } from "yaml";
import { generate } from "../src/engine.ts";
const data = JSON.parse(
  readFileSync("dist/index.html", "utf8")
    .split("const data=")[1]
    .split(",base=")[0],
);
const host = "127.0.0.1";
for (const chosen of ["first", "second"]) {
  const dir = mkdtempSync(resolve("private-probe-"));
  const hits = new Set<string>();
  const nodes = await Promise.all(
    ["first", "second"].map(async (name) => {
      const server = createServer((s) => {
        s.on("error", () => {});
        s.setTimeout(3000, () => s.destroy());
        s.once("data", () => {
          s.write(Buffer.from([5, 0]));
          s.once("data", (b) => {
            if (
              b[0] === 5 &&
              b[1] === 1 &&
              b[3] === 1 &&
              b.length >= 10 &&
              b.readUInt16BE(8) === 443 &&
              ["1.1.1.1", "1.0.0.1"].includes([...b.subarray(4, 8)].join("."))
            )
              hits.add(name);
            s.destroy();
          });
        });
      });
      server.listen(0, host);
      await once(server, "listening");
      const a = server.address();
      if (!a || typeof a === "string") throw Error("port");
      return { name, port: a.port, server };
    }),
  );
  const udp = createSocket("udp4");
  udp.bind(0, host);
  await once(udp, "listening");
  const port = udp.address().port;
  udp.close();
  const c = parse(
    generate(data, {
      client: "flclash",
      mode: "profile",
      group: "",
      url: "https://example.invalid/nodes",
      remote: "",
      dns: true,
      geo: true,
      wifi: false,
      privacy: false,
      advanced: false,
    }).body,
  );
  delete c["proxy-providers"];
  c.proxies = nodes.map((n) => ({
    type: "socks5",
    name: n.name,
    server: host,
    port: n.port,
  }));
  c["proxy-groups"] = [{ name: "NR-Main", type: "select", proxies: [chosen] }];
  c.dns.listen = host + ":" + port;
  c.dns["fake-ip-filter"] = ["+.example.org"];
  c["log-level"] = "warning";
  const file = join(dir, "test.yaml");
  writeFileSync(file, stringify(c));
  const core = spawn(
    process.env.CONCORD || "concord",
    ["run", "-c", file, "-d", dir],
    { cwd: dir, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
  );
  let log = "";
  core.stderr.on("data", (b) => (log += b));
  core.stdout.on("data", (b) => (log += b));
  const query = createSocket("udp4");
  try {
    for (let i = 0; i < 20 && !hits.size && core.exitCode === null; i++) {
      await delay(300);
      query.send(
        Buffer.from(
          "face010000010000000000000570726f6265076578616d706c65036f72670000010001",
          "hex",
        ),
        port,
        host,
      );
    }
    await delay(300);
    if (hits.size !== 1 || !hits.has(chosen))
      throw Error("No matching DoH connection: " + log.slice(0, 550));
    console.log(
      "DoH via NR-Main ->",
      chosen,
      "verified (mock transport, no forwarding)",
    );
  } finally {
    query.close();
    if (core.exitCode === null) {
      core.kill();
      await once(core, "exit");
    }
    for (const n of nodes) n.server.close();
    rmSync(dir, { recursive: true, force: true });
  }
}
