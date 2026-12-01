"""cut.py IMG.png OUT_cut.png : background remover (851-labs) + cutout_clean.py. Exit 3 on billing errors."""
import sys, os, json, time, subprocess
SP = '/tmp/claude-0/-home-user-video/7984b287-e99e-540e-8a90-ff84f52fe86d/scratchpad'
sys.path.insert(0, SP + '/scripts')
import rep
img, out = sys.argv[1], sys.argv[2]
d = os.path.join(os.path.dirname(os.path.abspath(out)), '_raw'); os.makedirs(d, exist_ok=True)
pre = os.path.splitext(os.path.basename(out))[0] + '_raw'
ledger = SP + '/work/charlib/gen_ledger.jsonl'
try:
    pred, files = rep.run(None, {"image": "@" + img, "format": "png", "background_type": "rgba"}, d, pre,
                          version='a029dff38972b5fda4ec5d75d7d1cd25aeff621d2cf4946a41055d7db66b80bc')
except Exception as e:
    msg = str(e); open(ledger, 'a').write(json.dumps({'t': time.strftime('%H:%M:%S'), 'remover': img, 'error': msg[:300]}) + '\n')
    low = msg.lower()
    if 'http 402' in low or 'insufficient' in low or 'billing' in low or 'credit' in low:
        print('BILLING_STOP', msg[:300]); sys.exit(3)
    print('ERROR', msg[:300]); sys.exit(2)
open(ledger, 'a').write(json.dumps({'t': time.strftime('%H:%M:%S'), 'remover': img, 'status': pred.get('status'), 'files': files}) + '\n')
if not files:
    print('FAILED', str(pred.get('error'))[:300]); sys.exit(2)
r = subprocess.run([SP + '/venv/bin/python', '-I', SP + '/scripts/cutout_clean.py', files[0], img, out], capture_output=True, text=True)
print(r.stdout[-600:], r.stderr[-600:])
