#!/bin/bash
# CTC-align every TTS output (chars only) -> tts/ctc_XXX.json
SP=/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad
T=$SP/work/full/voice/tts
for j in $T/out/*.json; do
  id=$(basename $j .json); [ -f $T/ctc_$id.json ] && continue
  TXT=$($SP/venv/bin/python -I -c "import json,re;print(re.sub(r'[^一-鿿]','',json.load(open('$j'))['text']))")
  D=$($SP/venv/bin/python -I -c "import json;print(json.load(open('$j'))['dur'])")
  echo -n "$id $TXT: "
  nice $SP/venv/bin/python -I $SP/work/sample/guide_v3/scripts/ctc_units.py $T/out/$id.wav 0 $D "$TXT" --json $T/ctc_$id.json 2>/dev/null | awk '{printf "%s%.2f(%s) ", $1, $2, $4}'; echo
done
