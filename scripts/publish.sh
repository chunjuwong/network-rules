#!/usr/bin/env bash
set -euo pipefail
[[ -n "$EXPECTED_ID" && "$EXPECTED_ID" == "$ACTUAL_ID" ]]
[[ "$CHANNEL" == beta || "$CHANNEL" == release ]]
[[ "$(git ls-remote origin refs/heads/main | cut -f1)" == "$GITHUB_SHA" ]]
git config user.name 'github-actions[bot]'
git config user.email '41898282+github-actions[bot]@users.noreply.github.com'
if [[ "$CHANNEL" == release ]]; then
  [[ "$VERSION" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]]
  node src/verify.ts beta "$GITHUB_SHA"
  [[ -z "$(git ls-remote origin "refs/tags/$VERSION")" ]]
  export CHANNEL="$VERSION"
  pnpm build && pnpm test || exit 1
  index="$RUNNER_TEMP/tag-index"
  (cd dist && GIT_INDEX_FILE="$index" git --git-dir="$GITHUB_WORKSPACE/.git" --work-tree="$PWD" add -f --all -- .)
  tagtree="$(GIT_INDEX_FILE="$index" git write-tree)"
  tagged="$(git commit-tree "$tagtree" -m "Snapshot $VERSION from $GITHUB_SHA")"
  git push origin "$tagged:refs/tags/$VERSION"
  node src/verify.ts "$VERSION" "$GITHUB_SHA" local
  export CHANNEL=release
fi
pnpm build
pnpm test
dest="$RUNNER_TEMP/publish"
old="$(git ls-remote origin "refs/heads/$CHANNEL" | cut -f1)"
if [[ -n "$old" ]]; then
  git fetch origin "refs/heads/$CHANNEL"
  git worktree add --detach "$dest" FETCH_HEAD
  [[ "$(git -C "$dest" rev-parse HEAD)" == "$old" ]]
  node src/verify.ts "$old" "" "$dest"
  while IFS= read -r -d '' path; do
    [[ ! -L "$dest/$path" ]] || exit 1
    if [[ ! -f "dist/$path" ]]; then
      # Retire only the replaced Beta 12 presets, never unrelated files.
      if [[ "$path" =~ ^stash/(managed|filtered)-(lite|platforms)(-regions)?(-provider)?[.]stoverride$ ||
            "$path" =~ ^flclash/Network[[:space:]]Rules[[:space:]]·[[:space:]](业务版|过滤版)(带平台和地区|带平台|带地区|（精简）)[.]js$ ]]; then
        git -C "$dest" rm -- "$path"
      else
        exit 1
      fi
    fi
  done < <(git -C "$dest" ls-files -z)
else
  git worktree add --orphan -b "initial-$CHANNEL" "$dest"
fi
cp -R dist/. "$dest/"
git -C "$dest" add --all
if ! git -C "$dest" diff --cached --quiet; then
  git -C "$dest" commit -m "Distribute $CHANNEL from $GITHUB_SHA"
  git -C "$dest" push origin "HEAD:refs/heads/$CHANNEL"
fi
if ! node src/verify.ts "$CHANNEL" "$GITHUB_SHA" local; then
  if [[ -n "$old" && "$(git -C "$dest" rev-parse HEAD)" != "$old" ]]; then
    git -C "$dest" revert --no-edit HEAD
    git -C "$dest" push origin "HEAD:refs/heads/$CHANNEL"
  fi
  exit 1
fi
