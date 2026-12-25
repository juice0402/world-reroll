#!/bin/bash
# まとめた 版を release の 枝に 置く（その 枝の 木は 出した フォルダの 中身＝index.html＋assets/ と、main の RELEASES.md・docs/kobo/ の 写し）
# 使い方：bash tools/bundle/push.sh <出した フォルダ> <main の コミット> [--dry]
# ・中身が 前と 同じなら 何も 足さない
# ・RELEASES.md の いちばん 上の 版（例：## v1.0）の タグが まだ なければ、release の コミットに タグを つける
#   （工房の 取りこみと アプリは、この タグの コミットから index.html と assets/ を 取る）
#   工房の 取りこみは お知らせの 文を「タグの コミットの RELEASES.md」から 読むので、RELEASES.md も 木に 写す（司令塔 12/25）
# ・--dry：コミットは 作るが、どこにも 送らない（手元で ためす とき）
set -euo pipefail
OUT=$(cd "$1" && pwd); SHA=$2; DRY=${3:-}; BR=release
REPO=$(git rev-parse --show-toplevel); GD=$(git rev-parse --absolute-git-dir)
[ -f "$OUT/index.html" ] && [ -d "$OUT/assets" ] || { echo "× $OUT に index.html と assets/ が ない"; exit 1; }
[ -f "$REPO/RELEASES.md" ] && cp "$REPO/RELEASES.md" "$OUT/RELEASES.md"
# アプリの 包み（ios-kobo）は 同じ コミットの docs/kobo/（online.json・gamecenter.json・実績の 絵）も 読むので、木に 写す（12/25【ios】）
if [ -d "$REPO/docs/kobo" ]; then rm -rf "$OUT/docs/kobo"; mkdir -p "$OUT/docs"; cp -R "$REPO/docs/kobo" "$OUT/docs/kobo"; fi

git fetch -q --depth=1 origin "+refs/heads/$BR:refs/remotes/origin/$BR" 2>/dev/null || true
PARENT=$(git rev-parse -q --verify "refs/remotes/origin/$BR^{commit}" || true)

IDX=$(mktemp -u)
TREE=$(cd "$OUT" && GIT_INDEX_FILE="$IDX" git --git-dir="$GD" --work-tree=. add -A . && GIT_INDEX_FILE="$IDX" git --git-dir="$GD" write-tree)
rm -f "$IDX"

if [ -n "$PARENT" ] && [ "$(git rev-parse "$PARENT^{tree}")" = "$TREE" ]; then
  COMMIT=$PARENT; echo "release は 前と 同じ 中身（$(git rev-parse --short "$PARENT")）"
else
  COMMIT=$(git -c user.name=matome -c user.email=matome@users.noreply.github.com commit-tree "$TREE" ${PARENT:+-p "$PARENT"} -m "まとめた 版：main ${SHA:0:7}")
  echo "release に 置く コミット：$COMMIT（木 ${TREE:0:7}）"
  [ -n "$DRY" ] || git push -q origin "$COMMIT:refs/heads/$BR"
fi

if [ -f "$REPO/RELEASES.md" ]; then
  VER=$(grep -m1 -oE '^#+ *v?[0-9]+\.[0-9]+(\.[0-9]+)?' "$REPO/RELEASES.md" | grep -oE '[0-9]+\.[0-9]+(\.[0-9]+)?$' || true)
  if [ -n "$VER" ]; then
    if git ls-remote --exit-code --tags origin "refs/tags/v$VER" >/dev/null 2>&1; then echo "タグ v$VER は もう ある"
    else echo "タグ v$VER → $COMMIT"; [ -n "$DRY" ] || git push -q origin "$COMMIT:refs/tags/v$VER"; fi
  fi
fi
echo "commit=$COMMIT" >> "${GITHUB_OUTPUT:-/dev/null}"
