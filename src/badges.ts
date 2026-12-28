import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
// Scope and original sources: docs/icons.md. Never fetch icons from a subscription.
const official = new Map<string, string>();
for (const [name, digest] of Object.entries({
  Deno: "3d9962b5476f976f520be4281cd50e8a410d6f0a5ff1fb27417cc8df244ed0ed",
  Telegram: "54842d414c100f0110f90caf09ff58cd0d229629820e4576bd70befca88befd5",
})) {
  const raw = readFileSync("src/icons/" + name.toLowerCase() + ".svg");
  if (createHash("sha256").update(raw).digest("hex") !== digest)
    throw Error("Recheck icon source: " + name);
  official.set(name, "data:image/svg+xml;base64," + raw.toString("base64"));
}
// Original geometric lettering. No external fonts, logo packs or image requests.
const strokes: Record<string, string> = {
  A: "M0 14L5 0L10 14M2 9H8",
  B: "M0 0V14H6Q10 14 10 10.5T6 7H0M0 0H6Q9 0 9 3.5T6 7",
  C: "M10 2Q8 0 5 0Q0 0 0 7T5 14Q8 14 10 12",
  D: "M0 0V14H4Q10 14 10 7T4 0Z",
  E: "M10 0H0V14H10M0 7H8",
  F: "M10 0H0V14M0 7H8",
  G: "M10 2Q8 0 5 0Q0 0 0 7T5 14Q10 14 10 10V8H6",
  H: "M0 0V14M10 0V14M0 7H10",
  I: "M2 0H8M5 0V14M2 14H8",
  J: "M2 0H9V10Q9 14 5 14T0 10",
  K: "M0 0V14M10 0L0 8M4 5L10 14",
  L: "M0 0V14H10",
  M: "M0 14V0L5 8L10 0V14",
  N: "M0 14V0L10 14V0",
  O: "M5 0Q0 0 0 7T5 14T10 7T5 0Z",
  P: "M0 14V0H6Q10 0 10 4T6 8H0",
  Q: "M5 0Q0 0 0 7T5 14T10 7T5 0ZM6 10L11 15",
  R: "M0 14V0H6Q10 0 10 4T6 8H0M5 8L10 14",
  S: "M9 2Q8 0 5 0Q0 0 0 3.5Q0 6 5 7T10 10.5Q10 14 5 14Q2 14 0 12",
  T: "M0 0H10M5 0V14",
  U: "M0 0V9Q0 14 5 14T10 9V0",
  V: "M0 0L5 14L10 0",
  W: "M0 0L2 14L5 6L8 14L10 0",
  X: "M0 0L10 14M10 0L0 14",
  Y: "M0 0L5 7L10 0M5 7V14",
  Z: "M0 0H10L0 14H10",
  "0": "M5 0Q0 0 0 7T5 14T10 7T5 0ZM1 11L9 3",
  "8": "M5 0Q0 0 0 3.5T5 7T10 10.5T5 14T0 10.5T5 7T10 3.5T5 0Z",
  "1": "M1 4L6 0V14M1 14H10",
  "2": "M0 3Q1 0 5 0Q10 0 10 4L0 14H10",
  "3": "M0 0H10L4 6Q10 6 10 10T5 14Q2 14 0 12",
  "9": "M10 5Q10 0 5 0T0 5T5 9T10 5Q10 11 4 14",
  "7": "M0 0H10L3 14",
};
const colors = [
  "1258A1",
  "086E65",
  "6842B1",
  "A63458",
  "99500F",
  "1F657E",
  "41459D",
  "176442",
  "8C3E8C",
  "485975",
];
export function badge(name: string) {
  const supplied = official.get(name);
  if (supplied) return supplied;
  const letters = name.replace(/[^a-z0-9]/gi, "").toUpperCase();
  const initials = name.match(/[A-Z0-9]/g)?.join("") ?? "";
  const label = (initials.length === 2 ? initials : letters).slice(0, 2);
  const hash = Array.from(name).reduce(
    (h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0,
    0,
  );
  const paths = Array.from(label, (c, i) => {
    if (!strokes[c]) throw Error("Missing glyph " + name);
    return (
      '<path transform="translate(' +
      (label.length === 1 ? 15 : 7 + i * 16) +
      ' 13)" d="' +
      strokes[c] +
      '"/>'
    );
  }).join("");
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="40" height="40"><rect width="40" height="40" rx="11" fill="#' +
    colors[hash % colors.length] +
    '"/><path d="M22 0H29Q40 0 40 11V18Z" fill="#fff" opacity=".17"/><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
    paths +
    "</g></svg>";
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

// FlClash tabs and the popup menu display only the group name.
const categorySymbols: Record<string, string> = {
  综合生态: "🌐",
  社交与通信: "💬",
  邮箱与投递: "📧",
  身份与安全: "🔐",
  运营商与通信接口: "📡",
  人工智能与自动化: "🤖",
  开发与分发: "💻",
  云计算与托管: "☁️",
  域名与建站: "🌐",
  电商与创作者: "🛒",
  支付与金融: "💳",
  企业与合规: "🏢",
  物流与供应链: "📦",
  营销与客户服务: "📢",
  办公与文件: "📋",
  影音: "🎬",
  游戏: "🎮",
  新闻与知识: "📚",
  网络诊断: "🧪",
  旅行与本地生活: "✈️",
  自由职业与招聘: "💼",
};
const symbols: Record<string, string> = {
  "1Password": "🔑",
  Bitwarden: "🔑",
  Google: "🔎",
  Apple: "🍎",
  Microsoft: "🪟",
  Meta: "💬",
  TikTok: "🎵",
  Amazon: "🛒",
  Telegram: "✈️",
  GitHub: "🐙",
  GitLab: "🦊",
  Docker: "🐳",
  Spotify: "🎧",
  Tidal: "🎧",
  SoundCloud: "🎧",
  Airbnb: "🏠",
  Airalo: "📡",
  Airwallex: "💳",
  Airtable: "📊",
  Deno: "🦕",
  Firefox: "🦊",
};
export function tabLabel(name: string, category: string) {
  const symbol = symbols[name] ?? categorySymbols[category];
  if (!symbol) throw Error("No symbol for " + name);
  return symbol + " 平台 | " + name;
}

// Local artwork for the two action selectors. Tabs use the text emoji.
export function actionBadge(action: "DIRECT" | "REJECT") {
  const direct = action === "DIRECT";
  const shape = direct
    ? '<path d="M8 16H24M17 9L24 16L17 23"/>'
    : '<circle cx="16" cy="16" r="9"/><path d="M10 10L22 22"/>';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32"><rect width="32" height="32" rx="9" fill="' +
    (direct ? "#108355" : "#CB343F") +
    '"/><g fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' +
    shape +
    "</g></svg>";
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}
