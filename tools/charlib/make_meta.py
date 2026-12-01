"""make_meta.py POSE_DIR POSE BASE_EXPR EXPRS(a,b) ANCHORS_JSON NOTES [PATCH_REGION]"""
import sys, json, os
import numpy as np
from PIL import Image
d, pose, bexp, exprs, anchors, notes = sys.argv[1:7]
cut = Image.open(os.path.join(d, 'base_cut.png')); A = np.asarray(cut.convert('RGBA'))[..., 3]
ys, xs = np.where(A > 128)
meta = {'pose': pose, 'canvas': [cut.width, cut.height], 'base_expression': bexp, 'base': 'base.png', 'base_cut': 'base_cut.png',
        'expressions': {}, 'anchors': json.loads(anchors),
        'bbox': [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1], 'notes': notes}
for e in [x for x in exprs.split(',') if x]:
    j = json.load(open(os.path.join(d, 'patches', e + '.json')))
    meta['expressions'][e] = {'patch': f'patches/{e}.png', 'x': j['x'], 'y': j['y'], 'w': j['w'], 'h': j['h'],
                              'align_shift_px': j['shift_px'], 'ok': j['ok']}
if len(sys.argv) > 7:
    meta['patch_region'] = [int(v) for v in sys.argv[7].split(',')]
json.dump(meta, open(os.path.join(d, 'meta.json'), 'w'), indent=1, ensure_ascii=False)
print(json.dumps({'pose': pose, 'canvas': meta['canvas'], 'bbox': meta['bbox'], 'exprs': list(meta['expressions'])}))
