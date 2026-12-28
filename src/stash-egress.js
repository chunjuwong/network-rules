// Stash iOS 5.x Tile. Each invocation measures one existing selection.
const group = $argument;
const label = group.slice(group.indexOf(" ") + 1);
let finished = false;
function show(content, badge = "—") {
  if (finished) return;
  finished = true;
  const clock = new Date().toTimeString().slice(0, 5);
  $done({ title: badge + " " + label + " · " + clock, content });
}

// Resolve only SELECT chains. Never guess a node from its order or region.
async function selection() {
  const { groups, decisions } = await $stash.selectGroupDetails();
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
  if (/^(?:⛔ )?REJECT(?:-|$)/i.test(name)) return show("已拒绝", "⛔");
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

async function measure() {
  const before = await selection();
  if (!before || finished) return;
  const request = {
    url:
      "https://api.ip.sb/geoip?nr=" +
      Date.now() +
      "-" +
      Math.random().toString(36).slice(2),
    headers: {
      "X-Stash-Selected-Proxy": encodeURIComponent(before.name),
      "User-Agent": "NetworkRules-StashTile/1.0",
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
  if (error || !response) return show("请求失败");
  const status = response.status ?? response.statusCode;
  if (status !== 200)
    return show(status === 429 ? "检测限流" : "HTTP " + status);
  let data;
  try {
    data = JSON.parse(body);
  } catch {
    return show("响应异常");
  }
  if (!validIP(data?.ip)) return show("无有效 IP");
  const after = await selection();
  if (!after) return;
  if (before.path !== after.path) return show("已切换，待重测");
  const code = data.country_code;
  const badge =
    typeof code === "string" && /^[A-Z]{2}$/.test(code)
      ? String.fromCodePoint(...[...code].map((c) => c.charCodeAt(0) + 127397))
      : "IP";
  show(data.ip, badge);
}

setTimeout(() => show("检测超时"), 7500);
measure().catch(() => show("读取策略失败"));
