import type { Catalog, Options } from "./engine.ts";
function numeric(s: string) {
  if (!s.includes(":")) {
    const parts = s.split(".");
    if (
      parts.length !== 4 ||
      parts.some((x) => !/^(0|[1-9]\d{0,2})$/.test(x) || Number(x) > 255)
    )
      throw Error();
    return parts.reduce((v, k) => (v << 8n) + BigInt(k), 0n);
  }
  const halves = s.split("::");
  if (halves.length > 2) throw Error();
  const [left, right = []] = halves.map((x) => (x ? x.split(":") : []));
  const n = 8 - left.length - right.length;
  if (halves.length === 1 ? n !== 0 : n < 1) throw Error();
  const groups = [...left, ...Array(n).fill("0"), ...right];
  if (groups.some((x) => !/^[a-f0-9]{1,4}$/i.test(x))) throw Error();
  return groups.reduce<bigint>((v, k) => (v << 16n) + BigInt("0x" + k), 0n);
}
export function lookupAddress(ip: string, data: Catalog, o: Options) {
  try {
    const address = numeric(ip),
      six = ip.includes(":");
    const match = (cidr: string) => {
      const [net, len] = cidr.split("/");
      const bits = BigInt((six ? 128 : 32) - Number(len));
      return address >> bits === numeric(net) >> bits;
    };
    if (o.dns && ["1.1.1.1", "1.0.0.1"].includes(ip))
      return "DoH 上游地址 · 主出口";
    if (o.dns && ["223.5.5.5", "119.29.29.29"].includes(ip))
      return "引导解析地址 · 直连";
    const local = six
      ? ["::1/128", "fc00::/7", "fe80::/10", "ff00::/8"]
      : [
          "10.0.0.0/8",
          "127.0.0.0/8",
          "172.16.0.0/12",
          "192.168.0.0/16",
          "169.254.0.0/16",
          "224.0.0.0/4",
        ];
    if (local.some(match)) return "本地地址 · 直连";
    const prefix = o.geo && data[six ? "ipv6" : "ipv4"].find(match);
    if (prefix) return prefix + " · 国内直连";
    return o.mode === "profile" ? "未匹配 · NR-Main" : "未匹配 · 沿用原配置";
  } catch {
    return "请填写有效的 IPv4 或 IPv6 地址";
  }
}
