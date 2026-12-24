#!/bin/bash
# 画面の 点検の 用意（ブラウザと 日本語の 字）。ふだんは 約 45秒。ときどき 取りに 行く 先が おそくて 17分・30分 かかった（12/24）ので、
# 1つずつ 時間を 切って、おそければ やり直す（3回まで）。やり直した ときは 注記に 出す
set -u
try() {   # try <秒> <名前> <コマンド…>
  local limit=$1 name=$2; shift 2
  for i in 1 2 3; do
    local t=$SECONDS
    if timeout "$limit" "$@"; then echo "○ $name $((SECONDS - t))秒"; return 0; fi
    echo "::warning title=用意の やり直し::$name の $i回目が $((SECONDS - t))秒で 通らなかった"
    sudo dpkg --configure -a >/dev/null 2>&1 || true; sleep 5
  done
  echo "::error title=用意が できなかった::$name（3回）"; return 1
}
try 180 "点検の 部品（pip）" pip install -q playwright pillow numpy || exit 1
try 300 "ブラウザ（Chromium と WebKit）" python -m playwright install --with-deps chromium webkit || exit 1
# 字の 幅で 折り返しを 見る 点検が ある（作業場と 同じ Noto Sans CJK に そろえる）
try 150 "日本語の 字（Noto Sans CJK）" sudo apt-get install -y -q fonts-noto-cjk || exit 1
fc-match "sans-serif:lang=ja"
