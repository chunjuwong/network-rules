import { readFileSync } from "node:fs";
import { checkEntries } from "./artifacts.ts";
import { createHash } from "node:crypto";
import { setTimeout as wait } from "node:timers/promises";
const [ref, source, dest] = process.argv.slice(2);
const root =
  "https://raw.githubusercontent.com/" +
  process.env.GITHUB_REPOSITORY +
  "/" +
  ref +
  "/";
const disk = dest && dest !== "local";
async function check() {
  async function get(path: string) {
    if (
      !(
        disk &&
        /^[a-f0-9]{40,64}$/.test(ref) &&
        /^flclash\/Network Rules · (业务版|过滤版)(带平台和地区|带平台|带地区|（精简）)\.js$/.test(
          path,
        )
      ) &&
      !/^flclash\/Network Rules · (标准版|过滤版)(带策略和地区|带策略|带地区)?\.js$/.test(
        path,
      ) &&
      !/^[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)?\.(?:yaml|js|html|stoverride|json)$/.test(
        path,
      )
    )
      throw Error("unsafe path");
    if (disk) return readFileSync(dest + "/" + path);
    // GitHub Raw occasionally throttles a single file. Retry that file before
    // restarting the manifest check. Never skip the digest or byte comparison.
    const r = await fetchResource(root + path);
    if (
      !r.ok ||
      (r.headers.get("content-type")?.includes("text/html") &&
        path !== "index.html")
    )
      throw Error(path + " HTTP " + r.status);
    const body = Buffer.from(await r.arrayBuffer());
    if (dest === "local" && !readFileSync("dist/" + path).equals(body))
      throw Error("byte mismatch " + path);
    return body;
  }
  const m = JSON.parse((await get("manifest.json")).toString());
  if (source && m.source !== source) throw Error("source mismatch");
  // Historical releases may predate the current entry matrix.
  if (source) {
    if (m.channel !== ref) throw Error("channel mismatch");
    checkEntries(m.files, true);
  }
  for (const k of [
    "index.html",
    "rules/direct.yaml",
    "rules/global.yaml",
    "flclash/main.js",
    "stash/network.stoverride",
  ])
    if (!m.files[k]) throw Error("missing " + k);
  const paths = Object.keys(m.files);
  for (let i = 0; i < paths.length; i += 2)
    await Promise.all(
      paths.slice(i, i + 2).map(async (path) => {
        const buf = await get(path);
        if (createHash("sha256").update(buf).digest("hex") !== m.files[path])
          throw Error("digest mismatch " + path);
      }),
    );
  console.log(ref, paths.length, "verified");
}
async function fetchResource(url: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(15000),
    });
    if (attempt >= 4 || ![429, 502, 503, 504].includes(response.status))
      return response;
    await response.body?.cancel();
    await wait(1000 * 2 ** attempt + Math.floor(Math.random() * 500));
  }
}
for (let attempt = 0; ; attempt++) {
  try {
    await check();
    break;
  } catch (e) {
    if (disk || attempt === 4) throw e;
    console.warn(e);
    await wait(15000 * (attempt + 1));
  }
}
