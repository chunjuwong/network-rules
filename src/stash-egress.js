// Stash iOS 5.x Tile. Each invocation measures one existing selection.
const group = typeof $argument === "string" ? $argument : "";
const label = group.slice(group.indexOf(" ") + 1);
let finished = false;
let stage = "策略查询";
function show(content) {
  if (finished) return;
  finished = true;
  $done({ title: label || "出口检测", content });
}

// Stash provides two read-only routes to the selector state. Keep all
// subscription data local, including controller errors and proxy listings.
async function snapshot() {
  try {
    if (
      typeof $stash !== "undefined" &&
      typeof $stash.selectGroupDetails === "function"
    ) {
      const state = await $stash.selectGroupDetails();
      if (state?.groups && state.decisions) return state;
    }
  } catch {
    /* Try the local Clash-compatible interface below. */
  }
  if (typeof $httpAPI !== "function") return null;
  let result;
  try {
    result = await $httpAPI("GET", "/proxies");
  } catch {
    return null;
  }
  if (typeof result === "string") result = JSON.parse(result);
  if (!result?.proxies) throw new Error("Invalid proxy list");
  const groups = Object.create(null),
    decisions = Object.create(null);
  for (const [name, proxy] of Object.entries(result.proxies)) {
    if (!Array.isArray(proxy?.all)) continue;
    groups[name] = proxy.all;
    decisions[name] = proxy.now;
  }
  return { groups, decisions };
}

async function selection() {
  const state = await snapshot();
  // Some Tile contexts lack both controller methods. Only request the
  // configured group by name. Never retry with an unbound request.
  if (!state) return { name: group, path: null };
  const { groups, decisions } = state;
  const path = [];
  let name = group;
  if (!groups || !decisions || !Array.isArray(groups[group])) {
    return show("未找到策略组");
  }
  while (Array.isArray(groups[name])) {
    if (path.includes(name)) return show("策略组循环");
    path.push(name);
    const next = decisions[name];
    if (typeof next !== "string" || !next || !groups[name].includes(next)) {
      return show("未选定节点");
    }
    name = next;
  }
  if (/^(?:⛔ )?REJECT(?:-|$)/i.test(name)) return show("已拒绝");
  if (
    ["🌐 主节点", "🌍 海外平台", "🐟 漏网之鱼", "🟢 DIRECT"].includes(name) ||
    /^(?:🌐 地区|🎯 节点) \| /.test(name)
  ) {
    return show("分组信息不完整");
  }
  return { name, path: JSON.stringify([...path, name]) };
}

function validIP(ip) {
  if (typeof ip !== "string") return false;
  if (!ip.includes(":")) {
    const parts = ip.split(".");
    return (
      parts.length === 4 && parts.every((p) => /^\d{1,3}$/.test(p) && +p <= 255)
    );
  }
  const halves = ip.split("::");
  const words = halves.flatMap((part) => (part ? part.split(":") : []));
  return (
    (halves.length === 1
      ? words.length === 8
      : halves.length === 2 && words.length < 8) &&
    words.every((p) => /^[a-f\d]{1,4}$/i.test(p))
  );
}

function locationLine(data) {
  const code =
    typeof data.country === "string" ? data.country.toUpperCase() : "";
  let country = "";
  if (/^[A-Z]{2}$/.test(code) && code !== "ZZ") {
    const flag = String.fromCodePoint(
      ...[...code].map((c) => c.charCodeAt(0) + 127397),
    );
    const short = {
      HK: "香港",
      MO: "澳门",
      TW: "台湾",
      US: "美国",
      JP: "日本",
      SG: "新加坡",
      CN: "中国",
    };
    let name = short[code] || code;
    if (!short[code] && typeof Intl !== "undefined" && Intl.DisplayNames) {
      try {
        name =
          new Intl.DisplayNames(["zh-Hans"], { type: "region" }).of(code) ||
          code;
      } catch {
        // Keep the country code on runtimes without region names.
      }
    }
    country = flag + " " + name;
  }
  const raw = typeof data.city === "string" ? data.city.trim() : "";
  const cities = new Map([
    ["Hong Kong", "香港"],
    ["Singapore", "新加坡"],
    ["Tokyo", "东京"],
    ["Osaka", "大阪"],
    ["Taipei", "台北"],
    ["Seoul", "首尔"],
    ["Los Angeles", "洛杉矶"],
    ["San Jose", "圣何塞"],
    ["San Francisco", "旧金山"],
    ["New York City", "纽约"],
    ["New York", "纽约"],
    ["Seattle", "西雅图"],
    ["London", "伦敦"],
    ["Frankfurt am Main", "法兰克福"],
  ]);
  const city =
    raw.length <= 80 && !/[\x00-\x1f\x7f\u2028\u2029]/.test(raw)
      ? cities.get(raw) || raw
      : "";
  return [country, city && !country.endsWith(" " + city) ? city : ""]
    .filter(Boolean)
    .join(" · ");
}

async function measure() {
  if (!["🌐 主节点", "🌍 海外平台", "🐟 漏网之鱼"].includes(group))
    return show("面板参数无效");
  const before = await selection();
  if (!before || finished) return;
  stage = before.path ? "节点请求" : "组名请求";
  const request = {
    url:
      "https://ipinfo.io/json?nr=" +
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2),
    headers: {
      "X-Stash-Selected-Proxy": encodeURIComponent(before.name),
      "User-Agent": "NetworkRules-StashTile/1.2",
      Accept: "application/json",
      "Cache-Control": "no-cache, no-store",
      Connection: "close",
    },
    "auto-redirect": false,
    "auto-cookie": false,
    timeout: 5,
  };
  const [error, response, body] = await new Promise((resolve) =>
    $httpClient.get(request, (...args) => resolve(args)),
  );
  if (finished) return;
  if (error || !response) return show(stage + "失败");
  stage = "响应处理";
  const status = Number(response.status ?? response.statusCode);
  if (status !== 200)
    return show(status === 429 ? "检测限流" : "HTTP " + status);
  let data;
  try {
    data = typeof body === "string" ? JSON.parse(body) : body;
  } catch {
    return show("响应异常");
  }
  if (data?.bogon || !validIP(data?.ip)) return show("无有效 IP");
  if (before.path) {
    stage = "策略复核";
    const after = await selection();
    if (!after) return;
    if (!after.path) return show("策略复核不可用");
    if (before.path !== after.path) return show("已切换，待重测");
  }
  stage = "结果显示";
  show([locationLine(data), data.ip].filter(Boolean).join("\n"));
}

setTimeout(() => show(stage + "超时"), 7500);
measure().catch(() => show(stage + "异常"));
