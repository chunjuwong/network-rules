import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";
import { stringify, parse } from "yaml";
import { generate, type Catalog } from "./engine.ts";
const dir = mkdtempSync(resolve("private-test-"));
const data: Catalog = JSON.parse(
  readFileSync("dist/index.html", "utf8")
    .split("const data=")[1]
    .split(",base=")[0],
);
let count = 0;
try {
  for (const mode of ["profile", "overlay"] as const)
    for (const remote of ["", "https://example.invalid/beta"])
      for (const all of [false, true]) {
        const config = generate(data, {
          client: "flclash",
          mode,
          group: "PROXY",
          url: "https://example.invalid/nodes",
          dns: all,
          wifi: all,
          geo: all,
          privacy: all,
          advanced: all,
          remote,
        });
        const input =
          mode === "profile"
            ? config.body
            : stringify(
                runInNewContext(
                  config.body + "\nmain(c)",
                  {
                    c: {
                      "proxy-groups": [
                        { name: "PROXY", type: "select", proxies: ["DIRECT"] },
                      ],
                      rules: ["MATCH,DIRECT"],
                    },
                  },
                  { timeout: 2000 },
                ),
              );
        const file = join(dir, "test.yaml");
        writeFileSync(file, input);
        for (const flags of [[], ["--android"]]) {
          const r = JSON.parse(
            execFileSync(
              process.env.CONCORD || "concord",
              ["-t", "-c", file, ...flags],
              { encoding: "utf8" },
            ),
          );
          if (r.warnings.length) throw Error(JSON.stringify(r));
          count++;
        }
      }
  for (const file of [
    "Network Rules · 标准版",
    "Network Rules · 过滤版",
    "Network Rules · 标准版带地区",
    "Network Rules · 过滤版带地区",
    "Network Rules · 标准版带策略",
    "Network Rules · 过滤版带策略",
    "Network Rules · 标准版带策略和地区",
    "Network Rules · 过滤版带策略和地区",
  ]) {
    const script = readFileSync("dist/flclash/" + file + ".js", "utf8");
    for (const c of [
      { proxies: [], mode: "direct", rules: ["MATCH,DIRECT"] },
      {
        proxies: [
          { name: "香港 01", type: "socks5", server: "127.0.0.1", port: 1081 },
        ],
        rules: ["MATCH,REJECT"],
      },
      {
        "proxy-providers": {
          nodes: {
            type: "http",
            url: "https://example.invalid/nodes",
            path: "./providers/nodes.yaml",
            interval: 86400,
          },
        },
      },
    ]) {
      const built = runInNewContext(
        script + "\nmain(c)",
        { c },
        { timeout: 3000 },
      );
      const path = join(dir, "managed.yaml");
      writeFileSync(path, stringify(built));
      for (const flags of [[], ["--android"]]) {
        const r = JSON.parse(
          execFileSync(
            process.env.CONCORD || "concord",
            ["-t", "-c", path, "--document", ...flags],
            { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 },
          ),
        );
        if (r.warnings.length) throw Error(JSON.stringify(r.warnings));
        const groups = parse(r.document)["proxy-groups"];
        for (const [i, g] of built["proxy-groups"].entries()) {
          if (
            groups[i]?.name !== g.name ||
            (g.url && groups[i]?.url !== g.url) ||
            groups[i]?.proxies?.[0] !== g.proxies[0] ||
            (g.icon && groups[i]?.icon !== g.icon)
          )
            throw Error("Core lost group or icon at " + i);
        }
        count++;
      }
    }
  }
  console.log(count, "Concord checks passed");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
