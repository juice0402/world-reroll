#!/bin/bash
# 画面の 点検の 用意（点検の 部品・ブラウザ・ブラウザの 部品・日本語の 字）。ふだんは 合わせて 約 45秒。
# ときどき 取りに 行く 先が おそい（12/24：17分・30分・5分で 時間切れ）ので、1つずつ 時間を 切って 1回だけ やり直す。
# それでも だめなら あきらめる → check.yml の「落ちた 物を 別の 機械で」が その 組を ぜんぶ 回す。
# 使い方：bash tools/ci/setup.sh pip（部品を 入れて playwright の 版を 出す＝ブラウザの キャッシュの かぎ）／bash tools/ci/setup.sh（のこり）
set -u
NOTE="" START=$SECONDS
clean() {   # 時間切れで 止めても、sudo の 下の apt は のこって かぎを 持ちつづける → やり直しが 1〜2秒で 落ちる（12/24 #173 の 点検）。のこりを 止めて かぎを 外す
  for p in apt-get apt dpkg; do sudo pkill -9 -x "$p" 2>/dev/null; done
  sleep 2
  sudo rm -f /var/lib/dpkg/lock-frontend /var/lib/dpkg/lock /var/lib/apt/lists/lock /var/cache/apt/archives/lock
  sudo timeout 120 dpkg --configure -a >/dev/null 2>&1 || true
}
try() {   # try <名前> <1回目の 秒> <2回目の 秒> <コマンド…>
  local name=$1 a=$2 b=$3 i=0; shift 3
  for limit in "$a" "$b"; do
    i=$((i + 1)); local t=$SECONDS
    if timeout -k 10 "$limit" "$@"; then echo "○ $name $((SECONDS - t))秒"; NOTE="$NOTE$name $((SECONDS - t))秒・"; return 0; fi
    echo "::warning title=用意の やり直し::$name の ${i}回目が $((SECONDS - t))秒で 通らなかった（上限 ${limit}秒）"
    clean
  done
  echo "::error title=用意が できなかった::$name（2回）→ 別の 機械が この 組を 回し直す"; return 1
}
done_note() { [ $((SECONDS - START)) -ge 60 ] && echo "::notice title=用意が おそかった::${NOTE}合わせて $((SECONDS - START))秒"; return 0; }

parts() { try "点検の 部品（pip）" 90 150 pip install -q playwright pillow numpy; }
if [ "${1:-}" = pip ]; then
  parts || exit 1
  v=$(python -m playwright --version 2>/dev/null | tr -cd '0-9.')
  [ -n "${GITHUB_OUTPUT:-}" ] && echo "pw=$v" >> "$GITHUB_OUTPUT"
  echo "playwright $v"; done_note; exit 0
fi
python -c "import playwright, PIL, numpy" 2>/dev/null || parts || exit 1   # pip の 段を 通らずに 呼ばれても 動く（古い check.yml から 呼ばれた とき）
# ブラウザの 本体（キャッシュに あれば すぐ 終わる）と、ブラウザが 使う 部品（apt）を 分ける＝どちらが おそいか 分かる
try "ブラウザ（Chromium と WebKit）" 120 180 python -m playwright install chromium webkit || exit 1
try "ブラウザの 部品（apt）" 150 210 python -m playwright install-deps chromium webkit || exit 1
# 字の 幅で 折り返しを 見る 点検が ある（作業場と 同じ Noto Sans CJK に そろえる）
try "日本語の 字（Noto Sans CJK）" 60 120 sudo apt-get -o DPkg::Lock::Timeout=30 install -y -q fonts-noto-cjk || exit 1
fc-match "sans-serif:lang=ja"
done_note
