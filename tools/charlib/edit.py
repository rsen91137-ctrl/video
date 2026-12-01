"""edit.py BASE.png PROMPT.txt OUT_DIR PREFIX [REF.png ...]
One google/nano-banana-2 edit (2K, match_input_image, png). Appends to charlib/gen_ledger.jsonl.
Exit 3 on billing / credit errors (never retry those), 2 on other failures."""
import sys, os, json, time
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
sys.path.insert(0, SP + '/scripts')
import rep
base, ptxt, out_dir, prefix = sys.argv[1:5]
refs = sys.argv[5:]
prompt = open(ptxt).read().strip()
ledger = SP + '/work/charlib/gen_ledger.jsonl'
rec = {'t': time.strftime('%H:%M:%S'), 'prefix': prefix, 'base': base, 'refs': refs, 'prompt_file': ptxt}
try:
    pred, files = rep.run('google/nano-banana-2', {"prompt": prompt, "image_input": ["@" + base] + ["@" + r for r in refs],
                          "resolution": "2K", "aspect_ratio": "match_input_image", "output_format": "png"}, out_dir, prefix)
except Exception as e:
    msg = str(e)
    rec['error'] = msg[:300]
    open(ledger, 'a').write(json.dumps(rec) + '\n')
    low = msg.lower()
    if 'http 402' in low or 'insufficient' in low or 'billing' in low or 'credit' in low:
        print('BILLING_STOP', msg[:300]); sys.exit(3)
    print('ERROR', msg[:300]); sys.exit(2)
rec['status'] = pred.get('status'); rec['files'] = files; rec['id'] = pred.get('id')
if pred.get('status') != 'succeeded':
    rec['error'] = str(pred.get('error'))[:300]
open(ledger, 'a').write(json.dumps(rec) + '\n')
if pred.get('status') != 'succeeded':
    e = str(pred.get('error')).lower()
    if 'insufficient' in e or 'billing' in e or 'credit' in e or '402' in e:
        print('BILLING_STOP', e[:300]); sys.exit(3)
    print('FAILED', e[:300]); sys.exit(2)
print('OK', files)
