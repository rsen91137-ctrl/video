#!/usr/bin/env bash
# Downloads the SIL-OFL fonts used by the video into public/fonts.
set -euo pipefail
cd "$(dirname "$0")/../public/fonts"
base=https://raw.githubusercontent.com/google/fonts/main/ofl
curl -fL -o DelaGothicOne-Regular.ttf "$base/delagothicone/DelaGothicOne-Regular.ttf"
curl -fL -o ZCOOLQingKeHuangYou-Regular.ttf "$base/zcoolqingkehuangyou/ZCOOLQingKeHuangYou-Regular.ttf"
curl -fL -o ZCOOLKuaiLe-Regular.ttf "$base/zcoolkuaile/ZCOOLKuaiLe-Regular.ttf"
curl -fL -o NotoSansSC.ttf "$base/notosanssc/NotoSansSC%5Bwght%5D.ttf"
curl -fL -o Oswald.ttf "$base/oswald/Oswald%5Bwght%5D.ttf"
curl -fL -o Montserrat.ttf "$base/montserrat/Montserrat%5Bwght%5D.ttf"
