import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { expect, test } from "vitest";
import { parse } from "yaml";

type Tile = { name: string; argument: string; interval: number };
type Group = { name: string; proxies: string[] };
type Request = { url: string; headers: Record<string, string> };
type Result = { title: string; content: string };
const load = (file: string) => parse(readFileSync("dist/" + file, "utf8"));
const panel = load("panels/stash-egress.stoverride");
const tiles: Tile[] = panel.tiles;
const main = "🌐 主节点",
  overseas = "🌍 海外平台",
  other = "🐟 漏网之鱼";
const us = "🌐 地区 | 🇺🇸 美国",
  hk = "🌐 地区 | 🇭🇰 香港";
const groups: Record<string, string[]> = Object.fromEntries(
  load("stash/standard-regions.stoverride")["proxy-groups"].map((g: Group) => [
    g.name,
    g.proxies,
  ]),
);
groups[us].push("🇺🇸 US & 01", "US 02");
groups[hk].push("香港 01");
const defaults: Record<string, string> = {
  [main]: us,
  [overseas]: main,
  [other]: hk,
  [us]: "🇺🇸 US & 01",
  [hk]: "香港 01",
  "⛔ REJECT": "REJECT",
  "🟢 DIRECT": "DIRECT",
};

test("the optional panel contains no routing settings and is absent from every preset", () => {
  expect(
    Object.keys(panel)
      .filter((k) => !["name", "icon", "desc"].includes(k))
      .sort(),
  ).toEqual(["script-providers", "tiles"]);
  expect(tiles.map((t) => t.argument)).toEqual([main, overseas, other]);
  expect(new Set(tiles.map((t) => t.name)).size).toBe(3);
  expect(Object.keys(panel["script-providers"])).toEqual(
    tiles.map((t) => t.name),
  );
  for (const tile of tiles) {
    expect(tile.interval).toBe(300);
    expect(Object.keys(panel["script-providers"][tile.name])).toEqual([
      "payload",
    ]);
  }
  for (const path of Object.keys(load("manifest.json").files).filter((p) =>
    /^stash\/(standard|filtered)/.test(p),
  )) {
    const preset = readFileSync("dist/" + path, "utf8");
    expect(preset).not.toMatch(/^(tiles|script-providers):/m);
    const names = Array.from(
      preset.matchAll(/^ *- name: (.+)$/gm),
      (m) => m[1],
    );
    for (const tile of tiles) expect(names).toContain(tile.argument);
  }
});

async function run(
  index: number,
  choices: Record<string, string> = {},
  options: {
    status?: number;
    body?: string;
    change?: boolean;
    missing?: boolean;
    error?: boolean;
    timeout?: boolean;
  } = {},
) {
  const tile = tiles[index];
  const requests: Request[] = [],
    results: Result[] = [];
  let expire!: () => void;
  const decisions = { ...defaults, ...choices };
  let complete!: () => void;
  const done = new Promise<void>((resolve) => {
    complete = resolve;
  });
  runInNewContext(
    panel["script-providers"][tile.name].payload,
    {
      $argument: tile.argument,
      $stash: {
        selectGroupDetails: async () => ({
          groups: options.missing ? {} : groups,
          decisions,
        }),
      },
      setTimeout(fn: () => void) {
        expire = fn;
      },
      $done(result: Result) {
        results.push(result);
        complete();
      },
      $httpClient: {
        get(
          request: Request,
          callback: (
            error: string | null,
            response: { statusCode: number },
            body: string,
          ) => void,
        ) {
          requests.push(request);
          if (options.change) decisions[us] = "US 02";
          if (options.timeout) expire();
          callback(
            options.error ? "offline" : null,
            { statusCode: options.status ?? 200 },
            options.body ?? '{"ip":"203.0.113.9","country_code":"US"}',
          );
        },
      },
    },
    { timeout: 1000 },
  );
  await done;
  expire();
  expect(results).toHaveLength(1);
  return { ...results[0], requests };
}

test("three independent requests, inherited and alternate selections, encoded node names", async () => {
  const a = await run(0);
  const b = await run(1);
  const c = await run(
    2,
    {},
    { body: '{"ip":"2001:db8::8","country_code":"HK"}' },
  );
  const d = await run(2, { [other]: "🟢 DIRECT" });
  const requests = [a, b, c, d].map(({ requests }) => {
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({
      "auto-cookie": false,
      "auto-redirect": false,
      timeout: 5,
    });
    expect(requests[0].url).toMatch(
      /^https:\/\/api\.ip\.sb\/geoip\?nr=[0-9]+-[a-z0-9]+$/,
    );
    return requests[0];
  });
  expect(new Set(requests.map((r) => r.url)).size).toBe(4);
  expect(
    requests.map((r) =>
      decodeURIComponent(r.headers["X-Stash-Selected-Proxy"]),
    ),
  ).toEqual(["🇺🇸 US & 01", "🇺🇸 US & 01", "香港 01", "DIRECT"]);
  expect(a.content).toBe("203.0.113.9");
  expect(c.content).toBe("2001:db8::8");
  expect(c.title).toContain("🇭🇰 漏网之鱼");
});

test("rejected, missing, stale and cyclic selections never send a request", async () => {
  for (const item of [
    await run(0, { [main]: "⛔ REJECT" }),
    await run(1, { [us]: "⛔ REJECT" }),
    await run(2, { [other]: "已删除" }),
    await run(0, {}, { missing: true }),
  ])
    expect(item.requests).toHaveLength(0);
  const original = groups[us];
  try {
    groups[us] = [...original, main];
    expect(await run(0, { [us]: main })).toMatchObject({
      content: "策略组循环",
      requests: [],
    });
  } finally {
    groups[us] = original;
  }
});

test("no fallback, stale value or double completion after failure or switching", async () => {
  for (const [options, expected] of [
    [{ change: true }, "已切换，待重测"],
    [{ timeout: true }, "检测超时"],
    [{ status: 429 }, "检测限流"],
    [{ error: true }, "请求失败"],
    [{ body: "<html>" }, "响应异常"],
    [{ body: '{"ip":"999.1.1.1"}' }, "无有效 IP"],
  ] as const) {
    const result = await run(1, {}, options);
    expect(result.content).toBe(expected);
    expect(result.requests).toHaveLength(1);
  }
});
