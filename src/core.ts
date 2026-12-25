import { execFileSync } from "node:child_process";
import { writeFileSync, readFileSync, mkdtempSync, rmSync } from "node:fs";
import { resolve, join } from "node:path";
import { runInNewContext } from "node:vm";
import { stringify, parse } from "yaml";
import { generate, type Catalog } from "./engine.ts";
const dir = mkdtempSync(resolve("private-test-"));
const data: Catalog = Object.fromEntries(
  Object.entries(
    parse(readFileSync("src/catalog.yaml", "utf8")) as Record<string, string>,
  ).map(([k, v]) => [k, v.trim().split(/\s+/)]),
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
  console.log(count, "Concord checks passed");
} finally {
  rmSync(dir, { recursive: true, force: true });
}
