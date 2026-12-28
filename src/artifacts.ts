// Independent of the generator: a missing variant must fail verification even
// if the generator also omitted it from its own manifest.
export function checkEntries(files: Record<string, string>, online: boolean) {
  const expected = [
    "index.html",
    "flclash/main.js",
    "stash/network.stoverride",
    "panels/stash-egress.stoverride",
    ...["direct", "global", "ipv4", "ipv6", "filter"].map(
      (k) => "rules/" + k + ".yaml",
    ),
  ];
  for (const [slug, title] of [
    ["standard", "标准版"],
    ["filtered", "过滤版"],
  ])
    for (const [suffix, label] of [
      ["", ""],
      ["-regions", "带地区"],
      ["-strategies", "带策略"],
      ["-strategies-regions", "带策略和地区"],
    ]) {
      expected.push(
        "flclash/Network Rules · " + title + label + ".js",
        "stash/" + slug + suffix + ".stoverride",
      );
      if (online)
        expected.push("stash/" + slug + suffix + "-provider.stoverride");
    }
  for (const key of expected)
    if (!/^[a-f0-9]{64}$/.test(files[key] ?? ""))
      throw Error("Missing or invalid digest: " + key);
  if (
    !online &&
    Object.keys(files).some((path) => path.endsWith("-provider.stoverride"))
  )
    throw Error("Remote provider in offline build");
}
